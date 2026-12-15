"""Tạo và chạy lệnh thu thập cho một khu vực.

Từ ml/:
    python -m catalogue.collect run Z2 [--provenance <file.md>]   # thu thập, rồi loại dữ liệu cá nhân ngay
    python -m catalogue.collect status Z2 [--date YYYY-MM-DD]      # xem log: còn chạy không, có bị chặn không
    python -m catalogue.collect finish Z2 --date YYYY-MM-DD        # xử lý file thô còn sót sau khi bị dừng
    python -m catalogue.collect run Z1 --part cafe --queries "quán cà phê"   # chỉ thu thập phần mà lần
    python -m catalogue.collect run Z1 --part top --queries "nhà hàng" --bbox 10.8826,106.60,10.90,106.82
                                                                   # chạy bị dừng còn thiếu, vào <day>/Z1-<part>/
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from collections.abc import Callable, Iterable, Mapping
from datetime import date, datetime
from pathlib import Path

from catalogue.rules import load_zones
from catalogue.sanitize import sanitize_file, sha256_of

CATALOGUE_DIR = Path(__file__).resolve().parent
ML_DIR = CATALOGUE_DIR.parent
DATA_ROOT = ML_DIR / "data" / "external" / "gmaps"   # bị gitignore
MIN_FREE_GB = 10                                      # ngưỡng dừng: dung lượng ổ đĩa còn trống

# Các thiết lập luôn bị từ chối, dù giá trị là gì.
FORBIDDEN_SETTINGS = ("email", "extra_reviews", "proxies", "proxies_file")
MAX_CONCURRENCY = 2


def check_guardrails(settings: dict) -> None:
    """Báo ValueError nếu thiết lập yêu cầu điều bị cấm."""
    for key in FORBIDDEN_SETTINGS:
        if settings.get(key):  # mọi giá trị không rỗng / True đều là yêu cầu tính năng bị cấm
            raise ValueError(f"setting '{key}' is forbidden by spec 002 NFR-1")
    concurrency = int(settings.get("concurrency", 1))
    if not 1 <= concurrency <= MAX_CONCURRENCY:
        raise ValueError(f"concurrency must be 1..{MAX_CONCURRENCY} (NFR-1b), got {concurrency}")


def build_command(zone: dict, settings: dict, exe: str, queries_file: str, results_file: str) -> list[str]:
    """Trả về lệnh thu thập cho một khu vực, dưới dạng danh sách tham số.

    zone:     {"id": "Z2", "bbox": [minLat, minLon, maxLat, maxLon]}
    settings: {"depth": 3, "concurrency": 1, "lang": "vi", "grid_cell_km": 1, "zoom": 15,
               "exit_on_inactivity": "10m"}
    Báo ValueError nếu thiết lập yêu cầu điều bị cấm: email, extra_reviews,
    proxies, hoặc concurrency > 2.
    """
    check_guardrails(settings)
    bbox = ",".join(str(v) for v in zone["bbox"])  # "minLat,minLon,maxLat,maxLon", đúng dạng -grid-bbox cần
    # Dùng danh sách (không phải một chuỗi) để không shell nào phân tích lại: dấu cách và dấu nháy vẫn an toàn.
    return [
        exe,
        "-input", queries_file,
        "-results", results_file,
        "-depth", str(settings["depth"]),
        "-c", str(settings.get("concurrency", 1)),
        "-lang", settings["lang"],
        "-grid-bbox", bbox,
        "-grid-cell", str(settings["grid_cell_km"]),
        "-zoom", str(settings["zoom"]),
        "-exit-on-inactivity", settings["exit_on_inactivity"],
    ]


def build_env(base_env: Mapping[str, str], tool: dict) -> dict[str, str]:
    """Trả về bản sao của base_env có DISABLE_TELEMETRY=1 và đường dẫn Playwright lấy từ tool
    ({"browsers_path": ..., "driver_path": ...})."""
    env = dict(base_env)  # bản sao: không bao giờ sửa môi trường của nơi gọi
    env["DISABLE_TELEMETRY"] = "1"  # tắt gửi dữ liệu sử dụng
    env["PLAYWRIGHT_BROWSERS_PATH"] = tool["browsers_path"]  # trình duyệt nằm ở ổ D:
    env["PLAYWRIGHT_DRIVER_PATH"] = tool["driver_path"]
    return env


# ---------- chạy từng phần ----------

PART_NAME = re.compile(r"^[a-z0-9]+$")


def parse_bbox(text: str) -> list[float]:
    """"minLat,minLon,maxLat,maxLon" -> bốn số thực. Nếu không đúng thì báo ValueError."""
    values = [float(v) for v in text.split(",")]
    if len(values) != 4:
        raise ValueError(f"--bbox needs 4 numbers minLat,minLon,maxLat,maxLon, got {text!r}")
    return values


def plan_part(zone: dict, settings: dict, part: str | None = None, queries: list[str] | None = None,
              bbox: list[float] | None = None) -> tuple[dict, list[str]]:
    """Một lần chạy thu thập gì: (vùng chạy, các truy vấn).

    Không có part: cả khu vực với mọi truy vấn trong zones.json. Một part chỉ thu thập phần mà lần
    chạy bị dừng còn thiếu, vào thư mục riêng <zone>-<part>: snapshot của lần chạy trước không bao
    giờ bị sửa. Một part chỉ có thể THU HẸP phạm vi đã duyệt, không bao giờ mở rộng:
    truy vấn phải lấy từ zones.json, và bbox phải nằm trong bbox của khu vực.
    """
    if part is None:
        if queries is not None or bbox is not None:
            raise ValueError("--queries and --bbox need --part (spec 002 C24): a zone run is never narrowed")
        return zone, list(settings["queries"])
    if not PART_NAME.match(part):
        raise ValueError(f"part name must be lowercase letters and digits only, got {part!r}")
    chosen = list(settings["queries"]) if queries is None else list(queries)
    if not chosen or len(set(chosen)) != len(chosen) or not set(chosen) <= set(settings["queries"]):
        raise ValueError(f"part queries must be distinct and from zones.json {settings['queries']}, got {chosen}")
    box = list(zone["bbox"]) if bbox is None else [float(v) for v in bbox]
    z = zone["bbox"]
    if len(box) != 4 or not (box[0] < box[2] and box[1] < box[3]):
        raise ValueError(f"bbox must be minLat,minLon,maxLat,maxLon with min < max, got {box}")
    if not (box[0] >= z[0] and box[1] >= z[1] and box[2] <= z[2] and box[3] <= z[3]):
        raise ValueError(f"bbox {box} is not inside zone {zone['id']} bbox {z}")
    run = {"id": f"{zone['id']}-{part}", "name": f"{zone.get('name', '')}, part {part}", "bbox": box}
    return run, [q for q in settings["queries"] if q in chosen]  # theo thứ tự zones.json: luôn như nhau


def folder_id(zone_id: str, part: str | None) -> str:
    return zone_id if part is None else f"{zone_id}-{part}"


# ---------- đường dẫn và kiểm tra trước khi chạy ----------

def load_config(zones_path: Path) -> dict:
    """zones.json dưới dạng dict; khung toạ độ được rules.load_zones kiểm tra (báo lỗi sớm)."""
    load_zones(zones_path)
    return json.loads(Path(zones_path).read_text(encoding="utf-8"))


def find_zone(config: dict, zone_id: str) -> dict:
    for zone in config["zones"]:
        if zone["id"] == zone_id:
            return zone
    raise ValueError(f"unknown zone {zone_id!r}; known: {[z['id'] for z in config['zones']]}")


def run_paths(data_root: Path, day: str, zone_id: str) -> dict[str, Path]:
    """Nơi lưu một lần chạy.

    snapshot/  <day>/<zone>/places.csv, reviews.csv, run.log   (snapshot, không bao giờ sửa)
    work/      _work/<day>_<zone>/raw.csv, queries.txt          (file thô: xoá sau khi loại dữ liệu cá nhân)
    Thư mục work nằm NGOÀI snapshot theo ngày, nên bước làm sạch không bao giờ thấy file thô.
    """
    snapshot = Path(data_root) / day / zone_id
    work = Path(data_root) / "_work" / f"{day}_{zone_id}"
    return {"snapshot": snapshot, "log": snapshot / "run.log", "work": work,
            "raw": work / "raw.csv", "queries": work / "queries.txt"}


def check_can_start(paths: dict[str, Path], exe: Path, min_free_gb: float = MIN_FREE_GB) -> None:
    """Từ chối bắt đầu nếu lần chạy vi phạm quy tắc. Báo ValueError kèm lý do."""
    if paths["snapshot"].exists() and any(paths["snapshot"].iterdir()):
        raise ValueError(f"{paths['snapshot']} already has files: a snapshot is never modified (FR-3); "
                         "re-collecting needs a PO decision (NFR-1e)")
    if paths["raw"].exists():
        raise ValueError(f"{paths['raw']} exists: run 'finish' for that run first")
    if not Path(exe).is_file():
        raise ValueError(f"scraper not found: {exe}")
    existing = next(p for p in [paths["snapshot"], *paths["snapshot"].parents] if p.exists())
    free_gb = shutil.disk_usage(existing).free / 1e9
    if free_gb < min_free_gb:
        raise ValueError(f"only {free_gb:.1f} GB free on the data drive (stop line {min_free_gb} GB)")


# ---------- log: còn chạy không, có dấu hiệu bị chặn không ----------

FOUND = re.compile(r"^(\d+) places found$")
CELLS = re.compile(r"grid scraping: ~(\d+) cells")
BLOCK_WORDS = re.compile(r"captcha|unusual traffic|/sorry/", re.IGNORECASE)
ZERO_STREAK_STOP = 10  # chừng này lượt tìm liên tiếp ra 0 quán thì có vẻ đã bị chặn


def log_health(lines: Iterable[str]) -> dict:
    """Tóm tắt log. Chỉ đếm số: không chép ra quán, người review hay URL nào."""
    health = {"cells": None, "searches_done": 0, "places_found": 0, "place_pages": 0,
              "zero_streak": 0, "max_zero_streak": 0, "warnings": 0, "errors": 0,
              "not_success": 0, "block_words": 0, "exited": False}
    for line in lines:
        if BLOCK_WORDS.search(line):
            health["block_words"] += 1
        if (cells := CELLS.search(line)) and health["cells"] is None:
            health["cells"] = int(cells.group(1))
        try:
            entry = json.loads(line)
        except ValueError:
            continue  # dòng tiêu đề và các dòng chữ thường khác
        if not isinstance(entry, dict):
            continue
        level, message = entry.get("level", ""), str(entry.get("message", ""))
        health["warnings"] += level in ("warn", "warning")
        health["errors"] += level in ("error", "fatal", "panic")
        health["not_success"] += "status" in entry and entry["status"] != "success"
        # "job finished" được ghi cho cả lượt tìm kiếm VÀ lượt mở trang quán;
        # chỉ lượt mở trang quán được đếm. URL chỉ được kiểm tra, không chép ra.
        health["place_pages"] += message == "job finished" and "/maps/place/" in str(entry.get("job", ""))
        health["exited"] |= message == "scrapemate exited"
        if found := FOUND.match(message):
            n = int(found.group(1))
            health["searches_done"] += 1
            health["places_found"] += n
            health["zero_streak"] = health["zero_streak"] + 1 if n == 0 else 0
            health["max_zero_streak"] = max(health["max_zero_streak"], health["zero_streak"])
    return health


def verdict(health: dict) -> str:
    """STOP: có vẻ bị chặn, dừng ngay và không bao giờ tìm cách vượt qua. CHECK: cần người đọc log.
    OK: không có gì bất thường."""
    if health["block_words"] or health["max_zero_streak"] >= ZERO_STREAK_STOP:
        return "STOP"
    if health["errors"] or health["warnings"] or health["not_success"]:
        return "CHECK"
    return "OK"


def read_log(path: Path) -> list[str]:
    return Path(path).read_text(encoding="utf-8", errors="replace").splitlines() if Path(path).exists() else []


# ---------- nguồn gốc dữ liệu: mỗi lần chạy thêm một mục Markdown ----------

def provenance_entry(f: dict) -> str:
    sanitized = f.get("sanitized") or {}
    health = f["health"]
    lines = [
        f"## {f['day']} / {f['zone']['id']} ({f['zone'].get('name', '')})",
        "",
        f"- **Status:** {f['status']}",
        f"- **Started / finished:** {f['started']} / {f['finished']} ({f['minutes']:.1f} min)",
        f"- **Tool:** gosom/google-maps-scraper {f['tool_version']}; exe SHA-256 `{f['exe_sha256']}`",
        f"- **Command:** `{subprocess.list2cmdline(f['command'])}`",
        "- **Environment:** `DISABLE_TELEMETRY=1`, Playwright browsers and driver on D:",
        f"- **Queries:** {'; '.join(f['queries'])}",
        f"- **Area:** bbox {f['zone']['bbox']} (minLat, minLon, maxLat, maxLon); "
        f"grid cell {f['settings']['grid_cell_km']} km; {health['cells']} cells",
    ]
    if sanitized:
        lines += [
            f"- **Raw file:** SHA-256 `{sanitized['raw_sha256']}`, {sanitized['raw_bytes']} bytes "
            "(deleted after sanitizing, plan D5)",
            f"- **Snapshot:** `places.csv` {sanitized['places']} rows, SHA-256 `{sanitized['places_sha256']}`; "
            f"`reviews.csv` {sanitized['reviews']} rows, SHA-256 `{sanitized['reviews_sha256']}`",
            f"- **Review text check (P-22):** share with Description == text_original: "
            f"{sanitized['description_equals_original']}",
        ]
    else:
        lines += ["- **Raw file:** none (the scraper wrote no results)"]
    lines += [
        f"- **Log:** {health['searches_done']} searches, {health['places_found']} places found, "
        f"{health['place_pages']} place pages; max zero-result streak {health['max_zero_streak']}; "
        f"warnings {health['warnings']}, errors {health['errors']}, not-success {health['not_success']}, "
        f"block words {health['block_words']}; verdict **{verdict(health)}**",
        "",
    ]
    return "\n".join(lines)


def append_provenance(path: Path, entry: str) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    new = not path.exists()
    with path.open("a", encoding="utf-8", newline="\n") as f:
        if new:
            f.write("# Provenance: Google Maps collection (spec 002 FR-2)\n\n")
        f.write(entry + "\n")


# ---------- chạy một khu vực ----------

Runner = Callable[[list[str], dict, Path, Path], int]


def run_process(command: list[str], env: dict, cwd: Path, log_path: Path) -> int:
    """Chạy công cụ thu thập và chờ. Không qua shell: danh sách tham số đi thẳng vào chương trình."""
    with Path(log_path).open("ab") as log:
        return subprocess.run(command, env=env, cwd=cwd, stdout=log, stderr=subprocess.STDOUT,
                              check=False).returncode


def finish(paths: dict[str, Path]) -> dict | None:
    """Loại dữ liệu cá nhân khỏi file thô, ghi vào snapshot rồi xoá file thô. None nếu không có file thô.
    Gọi hai lần vẫn an toàn: lần thứ hai không còn gì để làm."""
    if not paths["raw"].exists() or paths["raw"].stat().st_size == 0:
        if paths["raw"].exists():
            paths["raw"].unlink()
        return None
    return sanitize_file(paths["raw"], paths["snapshot"])


def run_zone(zone_id: str, *, zones_path: Path, provenance_path: Path, data_root: Path = DATA_ROOT,
             day: str | None = None, runner: Runner = run_process,
             base_env: Mapping[str, str] | None = None, min_free_gb: float = MIN_FREE_GB,
             part: str | None = None, queries: list[str] | None = None,
             bbox: list[float] | None = None) -> dict:
    """Thu thập một khu vực, loại dữ liệu cá nhân ngay, rồi ghi nguồn gốc. Trả về các trường của mục đó.

    File thô có dữ liệu cá nhân (tên, ảnh người review), nên nó được xử lý và xoá trong khối
    `finally`: kể cả khi lần chạy lỗi hoặc bị ngắt bằng Ctrl+C.
    part / queries / bbox: chạy từng phần (xem plan_part), được kiểm tra trước khi tạo bất cứ thứ gì.
    """
    config = load_config(zones_path)
    settings, tool = config["settings"], config["tool"]
    zone, run_queries = plan_part(find_zone(config, zone_id), settings, part, queries, bbox)
    day = day or date.today().isoformat()
    paths = run_paths(data_root, day, zone["id"])
    exe = Path(tool["exe"])
    check_can_start(paths, exe, min_free_gb)
    command = build_command(zone, settings, str(exe), str(paths["queries"]), str(paths["raw"]))
    env = build_env(os.environ if base_env is None else base_env, tool)

    paths["snapshot"].mkdir(parents=True, exist_ok=True)
    paths["work"].mkdir(parents=True, exist_ok=True)
    paths["queries"].write_text("\n".join(run_queries) + "\n", encoding="utf-8")

    started, clock, status, sanitized = datetime.now(), time.monotonic(), "incomplete", None
    try:
        code = runner(command, env, paths["work"], paths["log"])
        status = "complete (exit 0)" if code == 0 else f"incomplete (scraper exit code {code})"
    except KeyboardInterrupt:
        status = "interrupted (Ctrl+C)"
        raise
    finally:
        sanitized = finish(paths)  # không bao giờ để sót file thô
        fields = {
            "day": day, "zone": zone, "settings": settings, "status": status,
            "started": started.isoformat(timespec="seconds"),
            "finished": datetime.now().isoformat(timespec="seconds"),
            "minutes": (time.monotonic() - clock) / 60,
            "tool_version": tool["version"], "exe_sha256": sha256_of(exe),
            "command": command, "queries": run_queries,
            "sanitized": sanitized, "health": log_health(read_log(paths["log"])),
        }
        append_provenance(provenance_path, provenance_entry(fields))
    return fields


# ---------- dòng lệnh ----------

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m catalogue.collect",
                                     description="Collect one zone with the Google Maps scraper.")
    parser.add_argument("action", choices=["run", "status", "finish"])
    parser.add_argument("zone", help="a zone id of zones.json, e.g. Z2")
    parser.add_argument("--date", help="snapshot date YYYY-MM-DD (default: today; required for finish)")
    parser.add_argument("--zones", type=Path, default=CATALOGUE_DIR / "zones.json")
    parser.add_argument("--data-root", type=Path, default=DATA_ROOT)
    parser.add_argument("--provenance", type=Path, default=DATA_ROOT / "provenance.md",
                        help="where the provenance entry is appended (spec 002 C21: specs/…/provenance.md)")
    parser.add_argument("--part", help="C24: collect a part of the zone into <day>/<zone>-<part>/")
    parser.add_argument("--queries", nargs="+", help="with --part: some of the zones.json queries")
    parser.add_argument("--bbox", help="with --part: minLat,minLon,maxLat,maxLon inside the zone")
    args = parser.parse_args(argv)
    day = args.date or date.today().isoformat()
    paths = run_paths(args.data_root, day, folder_id(args.zone, args.part))

    try:
        if args.action == "status":
            health = log_health(read_log(paths["log"]))
            n_queries = (len(paths["queries"].read_text(encoding="utf-8").split("\n")) - 1
                         if paths["queries"].exists() else len(load_config(args.zones)["settings"]["queries"]))
            total = (health["cells"] or 0) * n_queries
            age = time.time() - paths["log"].stat().st_mtime if paths["log"].exists() else None
            print(json.dumps({**health, "searches_total": total or None,
                              "log_seconds_since_last_write": round(age) if age is not None else None,
                              "raw_file_present": paths["raw"].exists(), "verdict": verdict(health)},
                             indent=2))
            return 0
        if args.action == "finish":
            if not args.date:
                raise ValueError("finish needs --date (the day the run started)")
            print(json.dumps(finish(paths), indent=2))
            return 0
        bbox = parse_bbox(args.bbox) if args.bbox is not None else None
        fields = run_zone(args.zone, zones_path=args.zones, provenance_path=args.provenance,
                          data_root=args.data_root, day=day, part=args.part, queries=args.queries,
                          bbox=bbox)
    except (ValueError, OSError) as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    sanitized = fields["sanitized"] or {}
    print(f"{fields['zone']['id']}: {fields['status']}; places {sanitized.get('places', 0)}, "
          f"reviews {sanitized.get('reviews', 0)}; verdict {verdict(fields['health'])}")
    return 0 if fields["status"].startswith("complete") else 1


if __name__ == "__main__":
    sys.exit(main())
