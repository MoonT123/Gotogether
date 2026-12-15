"""Spec 002 AC-1 (offline part): the collection command respects the NFR-1 guardrails.

The real run (snapshot + provenance) is checked with evidence in tasks T-24..T-26 (analysis AN-6).
LOCKED after QA approval (step 7). Do not edit to make code pass.
"""
import pytest

from catalogue.collect import build_command, build_env

ZONE = {"id": "ZA", "bbox": [10.0, 106.0, 10.1, 106.1]}
SETTINGS = {"depth": 3, "concurrency": 1, "lang": "vi", "grid_cell_km": 1, "zoom": 15,
            "exit_on_inactivity": "10m"}


def command(**settings_overrides):
    return build_command(ZONE, {**SETTINGS, **settings_overrides}, "scraper.exe", "queries.txt",
                         "raw.csv")


def test_ac1_command_has_no_forbidden_flags():
    cmd = command()

    for flag in ("-email", "-extra-reviews", "-proxies", "-proxies-file"):
        assert flag not in cmd, f"{flag} is forbidden by NFR-1"


def test_ac1_command_concurrency_is_at_most_two():
    cmd = command()

    assert int(cmd[cmd.index("-c") + 1]) <= 2


def test_ac1_command_targets_the_zone_and_files():
    cmd = command()

    assert cmd[0] == "scraper.exe"
    assert [float(x) for x in cmd[cmd.index("-grid-bbox") + 1].split(",")] == ZONE["bbox"]
    assert cmd[cmd.index("-input") + 1] == "queries.txt"
    assert cmd[cmd.index("-results") + 1] == "raw.csv"
    assert cmd[cmd.index("-lang") + 1] == "vi"  # C6


@pytest.mark.parametrize("key, value", [("email", True), ("extra_reviews", True),
                                        ("proxies", "socks5://127.0.0.1:9050"), ("concurrency", 3)])
def test_ac1_forbidden_settings_are_refused(key, value):
    with pytest.raises(ValueError):
        command(**{key: value})


def test_ac1_env_disables_telemetry_and_sets_playwright_paths():
    base = {"PATH": "C:/Windows"}

    env = build_env(base, {"browsers_path": "D:/tools/browsers", "driver_path": "D:/tools/driver"})

    assert env["DISABLE_TELEMETRY"] == "1"
    assert env["PLAYWRIGHT_BROWSERS_PATH"] == "D:/tools/browsers"
    assert env["PLAYWRIGHT_DRIVER_PATH"] == "D:/tools/driver"
    assert env["PATH"] == "C:/Windows"
    assert "DISABLE_TELEMETRY" not in base  # the caller's environment is not modified
