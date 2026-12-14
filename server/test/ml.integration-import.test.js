import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { migrate } from "../src/db/schema.js";
import { importPlaces } from "../src/db/importPlaces.js";
import { importCatalogue } from "../src/db/importCatalogue.js";
import { seedIfEmpty } from "../src/db/seed.js";

test("JSON and CSV import share a place key and retain the original database ID", () => {
  const db = new DatabaseSync(":memory:");
  const dir = mkdtempSync(join(tmpdir(),"gotogether-import-"));
  try {
    migrate(db);
    const csv = join(dir,"catalogue.csv");
    const header = "place_key,name,venue,latitude,longitude,rating,review_count,zone,address,category\n";
    const write = key => writeFileSync(csv,header + `${key},Fixture Restaurant,restaurant,10.77,106.7,4.5,10,Z1,Test address,Restaurant\n`);
    const record = key => ({place_key:key,name:"Fixture Restaurant",venue:"restaurant",
      address:"Test address",area:"Z1",city:"Ho Chi Minh City",lat:10.77,lng:106.7,
      rating:4.5,review_count:10,opening_hours:null});
    write("ChIJ-json-first");
    assert.throws(()=>importCatalogue(db,csv),/seed the database first/);
    assert.equal(seedIfEmpty(db),true);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM date_ideas").get().n,4);
    const row = key => db.prepare("SELECT * FROM places WHERE place_key=?").get(key);
    assert.equal(importPlaces(db,[record("ChIJ-json-first")]).inserted,1);
    const id1=row("ChIJ-json-first").id;
    assert.equal(importCatalogue(db,csv).inserted,0);
    assert.equal(row("ChIJ-json-first").id,id1);
    assert.equal(row("ChIJ-json-first").source_id,"ChIJ-json-first");
    assert.equal(row("ChIJ-json-first").price_min,null);
    assert.equal(row("ChIJ-json-first").price_max,null);

    write("ChIJ-csv-first");
    assert.equal(importCatalogue(db,csv).inserted,1);
    const id2=row("ChIJ-csv-first").id;
    assert.equal(importPlaces(db,[record("ChIJ-csv-first")]).inserted,0);
    assert.equal(row("ChIJ-csv-first").id,id2);
    assert.equal(row("ChIJ-csv-first").source_id,"ChIJ-csv-first");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM places WHERE place_key IN (?,?)").get("ChIJ-json-first","ChIJ-csv-first").n,2);
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
  } finally {
    db.close();
    rmSync(dir,{recursive:true,force:true});
  }
});
