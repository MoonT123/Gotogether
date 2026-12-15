import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

// These tests start fresh Node processes, because the configuration is read once when env.js is first imported.
const serverRoot = path.resolve(import.meta.dirname, "..");
const envModule = pathToFileURL(path.join(serverRoot, "src/config/env.js")).href;
const emptyDir = mkdtempSync(path.join(tmpdir(), "gotogether-env-")); // no .env file here for dotenv to pick up
const STRONG = "k".repeat(16) + "9f2c".repeat(8);

/** Loads the config in a clean process with exactly these environment variables. */
function loadConfig(vars) {
  const script = `const { default: c } = await import(${JSON.stringify(envModule)});
    console.log("CONFIG " + JSON.stringify({ isProduction: c.isProduction, env: c.env, min: c.passwordMinLength, secretIsFallback: c.jwtSecret === "dev-only-secret-change-me" }));`;
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", script], {
    cwd: emptyDir,
    env: { PATH: process.env.PATH, ...vars },
    encoding: "utf8",
  });
  const line = run.stdout.split("\n").find((l) => l.startsWith("CONFIG "));
  return { ok: run.status === 0, stderr: run.stderr, config: line && JSON.parse(line.slice(7)) };
}

test("an unset or unknown NODE_ENV counts as production and demands a strong JWT_SECRET", () => {
  for (const vars of [{}, { NODE_ENV: "production" }, { NODE_ENV: "staging" }, { NODE_ENV: "prod" }]) {
    const r = loadConfig(vars);
    assert.equal(r.ok, false, JSON.stringify(vars));
    assert.match(r.stderr, /JWT_SECRET must be set/, JSON.stringify(vars));
  }
  for (const secret of ["short", "dev-only-secret-change-me", "change-me-to-a-long-random-string"]) {
    const r = loadConfig({ JWT_SECRET: secret });
    assert.equal(r.ok, false, secret);
    assert.match(r.stderr, /too weak/, secret);
  }
});

test("production mode is on whenever NODE_ENV is not explicitly development or test", () => {
  for (const vars of [{ JWT_SECRET: STRONG }, { NODE_ENV: "production", JWT_SECRET: STRONG }, { NODE_ENV: "staging", JWT_SECRET: STRONG }]) {
    const r = loadConfig(vars);
    assert.equal(r.ok, true, r.stderr);
    assert.equal(r.config.isProduction, true, JSON.stringify(vars));
    assert.equal(r.config.secretIsFallback, false);
  }
  assert.equal(loadConfig({ JWT_SECRET: STRONG }).config.env, "production");
});

test("development and test are the only modes that may use the fallback secret", () => {
  for (const NODE_ENV of ["development", "Development", "test"]) {
    const r = loadConfig({ NODE_ENV });
    assert.equal(r.ok, true, `${NODE_ENV}: ${r.stderr}`);
    assert.equal(r.config.isProduction, false, NODE_ENV);
    assert.equal(r.config.secretIsFallback, true, NODE_ENV);
  }
});

test("the password minimum defaults to 8 characters", () => {
  assert.equal(loadConfig({ NODE_ENV: "test" }).config.min, 8);
});

test("production (NODE_ENV unset) never returns or logs a password-reset token", () => {
  const run = spawnSync(process.execPath, [path.join(serverRoot, "test/fixtures/prod-smoke.mjs")], {
    cwd: emptyDir,
    env: { PATH: process.env.PATH, JWT_SECRET: STRONG, DATABASE_PATH: ":memory:" },
    encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr);
  const line = run.stdout.split("\n").find((l) => l.startsWith("RESULT "));
  const result = JSON.parse(line.slice(7));

  assert.equal(result.isProduction, true);
  assert.equal(result.knownStatus, 200);
  assert.deepEqual(result.knownKeys, ["message"]); // no devResetToken
  assert.deepEqual(result.unknownKeys, ["message"]);
  assert.equal(result.sameMessage, true);

  const output = run.stdout + run.stderr;
  assert.doesNotMatch(output, /[0-9a-f]{64}/, "a reset token (64 hex characters) reached the log");
  assert.doesNotMatch(output, /token:/i);
});
