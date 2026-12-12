"""Unit tests for the collection runner (spec 002 T-23). No real scraper runs and nothing is sent
to Google: a FAKE runner writes a sample raw file and log lines instead (dependency injection).

Not locked: they may be extended freely. (AC-1's locked tests are in test_ac01_collect.py.)
"""
import hashlib
import json
from pathlib import Path

import pytest

from catalogue.collect import (ZERO_STREAK_STOP, check_can_start, log_health, main, run_paths,
                               run_zone, verdict)
from support import FAKE_SECRETS, all_text, raw_row, write_raw

DAY = "2026-01-15"
LOG_LINES = [
    "╔══ Google Maps Scraper ══╗",
    "grid scraping: ~2 cells (1.00 km each)",
    json.dumps({"level": "info", "message": "14 places found"}),
    json.dumps({"level": "info", "status": "success", "message": "job finished",
                "job": "Job{URL: https://example.invalid/maps/search/nh%C3%A0+h%C3%A0ng}"}),
    json.dumps({"level": "info", "status": "success", "message": "job finished",
                "job": "Job{URL: https://example.invalid/maps/place/Qu%C3%A1n+Th%E1%BB%AD}"}),
    json.dumps({"level": "info", "message": "scrapemate exited"}),
]


def config_file(tmp_path, **settings_overrides):
    exe = tmp_path / "fake_scraper.exe"
    exe.write_bytes(b"not a real program")
    settings = {"queries": ["nhà hàng", "quán cà phê"], "depth": 3, "concurrency": 1, "lang": "vi",
                "grid_cell_km": 1, "zoom": 15, "exit_on_inactivity": "10m", **settings_overrides}
    config = {"tool": {"version": "v1.30.1", "exe": str(exe), "browsers_path": "D:/b",
                       "driver_path": "D:/d"},
              "settings": settings,
              "zones": [{"id": "ZT", "name": "Test zone", "bbox": [10.0, 106.0, 10.1, 106.1]}]}
    path = tmp_path / "zones.json"
    path.write_text(json.dumps(config, ensure_ascii=False), encoding="utf-8")
    return path


class FakeScraper:
    """Behaves like the scraper: writes the -results file and log lines, returns an exit code."""

    def __init__(self, exit_code=0, write_results=True, interrupt=False):
        self.exit_code, self.write_results, self.interrupt = exit_code, write_results, interrupt
        self.calls = []

    def __call__(self, command, env, cwd, log_path):
        self.calls.append({"command": command, "env": env, "cwd": cwd})
        if self.write_results:
            # The command holds strings, as a real program receives them; write_raw wants a Path.
            write_raw(Path(command[command.index("-results") + 1]), [raw_row(1), raw_row(2)])
        log_path.write_text("\n".join(LOG_LINES) + "\n", encoding="utf-8")
        if self.interrupt:
            raise KeyboardInterrupt
        return self.exit_code


def run(tmp_path, scraper, **kwargs):
    return run_zone("ZT", zones_path=config_file(tmp_path), provenance_path=tmp_path / "prov.md",
                    data_root=tmp_path / "gmaps", day=DAY, runner=scraper,
                    base_env={"PATH": "x"}, min_free_gb=0, **kwargs)


def test_run_writes_a_sanitized_snapshot_and_deletes_the_raw_file(tmp_path):
    fields = run(tmp_path, FakeScraper())
    paths = run_paths(tmp_path / "gmaps", DAY, "ZT")

    assert fields["status"] == "complete (exit 0)"
    assert sorted(p.name for p in paths["snapshot"].iterdir()) == ["places.csv", "reviews.csv", "run.log"]
    assert not paths["raw"].exists()
    for secret in FAKE_SECRETS:
        assert secret not in all_text(paths["snapshot"]), secret


def test_provenance_records_the_fr2_fields_and_true_hashes(tmp_path):
    run(tmp_path, FakeScraper())
    snapshot = run_paths(tmp_path / "gmaps", DAY, "ZT")["snapshot"]
    text = (tmp_path / "prov.md").read_text(encoding="utf-8")

    for name in ("places.csv", "reviews.csv"):  # AC-2 later recomputes exactly these
        assert hashlib.sha256((snapshot / name).read_bytes()).hexdigest() in text
    for expected in ("v1.30.1", "nhà hàng; quán cà phê", "[10.0, 106.0, 10.1, 106.1]", "2 cells",
                     "`places.csv` 2 rows", "DISABLE_TELEMETRY=1", "verdict **OK**"):
        assert expected in text, expected
    assert "-email" not in text and "-extra-reviews" not in text and "-proxies" not in text
    for secret in FAKE_SECRETS:
        assert secret not in text


def test_the_scraper_gets_telemetry_off_and_the_callers_env_is_untouched(tmp_path):
    scraper, base = FakeScraper(), {"PATH": "x"}
    run_zone("ZT", zones_path=config_file(tmp_path), provenance_path=tmp_path / "p.md",
             data_root=tmp_path / "gmaps", day=DAY, runner=scraper, base_env=base, min_free_gb=0)

    assert scraper.calls[0]["env"]["DISABLE_TELEMETRY"] == "1"
    assert base == {"PATH": "x"}
    assert scraper.calls[0]["cwd"] == run_paths(tmp_path / "gmaps", DAY, "ZT")["work"]


def test_a_snapshot_is_never_overwritten(tmp_path):  # FR-3
    run(tmp_path, FakeScraper())
    places = run_paths(tmp_path / "gmaps", DAY, "ZT")["snapshot"] / "places.csv"
    before = places.read_bytes()

    with pytest.raises(ValueError, match="never modified"):
        run(tmp_path, FakeScraper())
    assert places.read_bytes() == before


def test_a_failed_run_is_still_sanitized_and_recorded(tmp_path):
    fields = run(tmp_path, FakeScraper(exit_code=3))

    assert fields["status"] == "incomplete (scraper exit code 3)"
    assert not run_paths(tmp_path / "gmaps", DAY, "ZT")["raw"].exists()
    assert "incomplete (scraper exit code 3)" in (tmp_path / "prov.md").read_text(encoding="utf-8")


def test_ctrl_c_still_sanitizes_and_deletes_the_raw_file(tmp_path):
    with pytest.raises(KeyboardInterrupt):
        run(tmp_path, FakeScraper(interrupt=True))

    paths = run_paths(tmp_path / "gmaps", DAY, "ZT")
    assert not paths["raw"].exists()
    assert (paths["snapshot"] / "places.csv").exists()
    assert "interrupted (Ctrl+C)" in (tmp_path / "prov.md").read_text(encoding="utf-8")


def test_a_run_without_results_is_recorded(tmp_path):
    fields = run(tmp_path, FakeScraper(write_results=False))

    assert fields["sanitized"] is None
    assert "the scraper wrote no results" in (tmp_path / "prov.md").read_text(encoding="utf-8")


def test_forbidden_settings_stop_before_anything_runs(tmp_path):
    scraper = FakeScraper()
    with pytest.raises(ValueError, match="extra_reviews"):
        run_zone("ZT", zones_path=config_file(tmp_path, extra_reviews=True),
                 provenance_path=tmp_path / "p.md", data_root=tmp_path / "gmaps", day=DAY,
                 runner=scraper, base_env={}, min_free_gb=0)
    assert scraper.calls == [] and not (tmp_path / "gmaps").exists()


def test_unknown_zone_and_missing_exe_are_refused(tmp_path):
    with pytest.raises(ValueError, match="unknown zone"):
        run_zone("Z9", zones_path=config_file(tmp_path), provenance_path=tmp_path / "p.md",
                 data_root=tmp_path / "gmaps", day=DAY, runner=FakeScraper(), min_free_gb=0)
    with pytest.raises(ValueError, match="scraper not found"):
        check_can_start(run_paths(tmp_path, DAY, "ZT"), tmp_path / "missing.exe", 0)


def test_low_disk_space_is_refused(tmp_path):
    exe = tmp_path / "x.exe"
    exe.write_bytes(b"x")
    with pytest.raises(ValueError, match="stop line"):
        check_can_start(run_paths(tmp_path, DAY, "ZT"), exe, min_free_gb=10**9)


# ---------- log_health and verdict (stop rule, NFR-1c) ----------

def test_log_health_counts_without_copying_content():
    health = log_health(LOG_LINES + [
        json.dumps({"level": "info", "message": "0 places found"}),
        json.dumps({"level": "warn", "message": "slow page"}),
        json.dumps({"level": "error", "status": "failed", "message": "job finished",
                    "job": "Job{URL: https://example.invalid/maps/place/X}"}),
        "not json at all",
    ])
    assert health["cells"] == 2
    assert (health["searches_done"], health["places_found"]) == (2, 14)
    assert (health["place_pages"], health["exited"]) == (2, True)  # the search job is not a page
    assert (health["warnings"], health["errors"], health["not_success"]) == (1, 1, 1)
    assert verdict(health) == "CHECK"


def test_verdict_stop_on_block_words_or_a_zero_streak():
    assert verdict(log_health(LOG_LINES)) == "OK"
    assert verdict(log_health(["Our systems have detected unusual traffic"])) == "STOP"
    zeros = [json.dumps({"message": "0 places found"})] * ZERO_STREAK_STOP
    assert verdict(log_health(zeros)) == "STOP"
    almost = zeros[:-1] + [json.dumps({"message": "3 places found"})] + zeros[:-1]
    assert log_health(almost)["max_zero_streak"] == ZERO_STREAK_STOP - 1
    assert verdict(log_health(almost)) == "OK"


def test_cli_finish_needs_a_date(capsys):
    assert main(["finish", "ZT"]) == 2
    assert "--date" in capsys.readouterr().err


# ---------- part runs (C24): collect only what a stopped zone run missed ----------

def test_a_part_run_uses_its_own_folder_queries_and_bbox(tmp_path):
    scraper = FakeScraper()
    fields = run(tmp_path, scraper, part="top", queries=["nhà hàng"], bbox=[10.05, 106.0, 10.1, 106.1])
    paths = run_paths(tmp_path / "gmaps", DAY, "ZT-top")
    command = scraper.calls[0]["command"]

    assert fields["zone"]["id"] == "ZT-top" and fields["queries"] == ["nhà hàng"]
    assert command[command.index("-grid-bbox") + 1] == "10.05,106.0,10.1,106.1"
    assert paths["queries"].read_text(encoding="utf-8") == "nhà hàng\n"
    assert (paths["snapshot"] / "places.csv").exists() and not paths["raw"].exists()
    provenance = (tmp_path / "prov.md").read_text(encoding="utf-8")
    assert f"## {DAY} / ZT-top" in provenance and "**Queries:** nhà hàng\n" in provenance


def test_a_part_run_never_touches_the_stopped_zone_snapshot(tmp_path):  # FR-3
    run(tmp_path, FakeScraper(exit_code=4294967295))
    zone_places = run_paths(tmp_path / "gmaps", DAY, "ZT")["snapshot"] / "places.csv"
    before = zone_places.read_bytes()

    run(tmp_path, FakeScraper(), part="cafe", queries=["quán cà phê"])
    assert zone_places.read_bytes() == before
    with pytest.raises(ValueError, match="never modified"):  # the same part twice: FR-3 again
        run(tmp_path, FakeScraper(), part="cafe", queries=["quán cà phê"])


def test_a_part_without_queries_or_bbox_takes_the_zone_settings(tmp_path):
    scraper = FakeScraper()
    fields = run(tmp_path, scraper, part="again")
    command = scraper.calls[0]["command"]

    assert fields["queries"] == ["nhà hàng", "quán cà phê"]
    assert command[command.index("-grid-bbox") + 1] == "10.0,106.0,10.1,106.1"


@pytest.mark.parametrize("kwargs, message", [
    ({"queries": ["nhà hàng"]}, "need --part"),                                  # a zone run is never narrowed
    ({"bbox": [10.0, 106.0, 10.05, 106.1]}, "need --part"),
    ({"part": "Top"}, "lowercase"),                                               # folder name stays simple
    ({"part": "../x"}, "lowercase"),                                              # no path tricks
    ({"part": "x", "queries": ["phở"]}, "from zones.json"),                       # never a new query
    ({"part": "x", "queries": []}, "from zones.json"),
    ({"part": "x", "queries": ["nhà hàng", "nhà hàng"]}, "distinct"),
    ({"part": "x", "bbox": [10.05, 106.0, 10.2, 106.1]}, "not inside"),           # never a wider area
    ({"part": "x", "bbox": [9.9, 106.0, 10.05, 106.1]}, "not inside"),
    ({"part": "x", "bbox": [10.08, 106.0, 10.05, 106.1]}, "min < max"),
    ({"part": "x", "bbox": [10.0, 106.0, 10.1]}, "min < max"),
])
def test_a_bad_part_is_refused_before_anything_runs(tmp_path, kwargs, message):
    scraper = FakeScraper()
    with pytest.raises(ValueError, match=message):
        run(tmp_path, scraper, **kwargs)
    assert scraper.calls == [] and not (tmp_path / "gmaps").exists()


def test_cli_part_errors_exit_2_without_running(tmp_path, capsys):
    zones = str(config_file(tmp_path))
    common = ["run", "ZT", "--zones", zones, "--data-root", str(tmp_path / "gmaps"), "--date", DAY,
              "--provenance", str(tmp_path / "p.md")]
    assert main(common + ["--part", "top", "--bbox", "10.05,106.0"]) == 2
    assert "4 numbers" in capsys.readouterr().err
    assert main(common + ["--part", "top", "--queries", "phở"]) == 2
    assert "from zones.json" in capsys.readouterr().err
    assert not (tmp_path / "gmaps").exists()


def test_cli_status_counts_searches_of_the_part_queries(tmp_path, capsys):
    run(tmp_path, FakeScraper(), part="cafe", queries=["quán cà phê"])
    assert main(["status", "ZT", "--part", "cafe", "--zones", str(config_file(tmp_path)),
                 "--data-root", str(tmp_path / "gmaps"), "--date", DAY]) == 0
    assert json.loads(capsys.readouterr().out)["searches_total"] == 2  # 2 cells x 1 query, not 2 x 2
