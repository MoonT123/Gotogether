"""Một lệnh duy nhất: đánh giá, huấn luyện và ghi một phiên bản model.

Từ ml/:  python -m recommender.train data/processed/2026-12-09 [--models-dir models/recommender]

Mã thoát: 0 xong; 1 phiên bản đã tồn tại; 2 snapshot không dùng được (thông báo ở stderr).
"""
from __future__ import annotations

import argparse
import json
import platform
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

from recommender import artifacts, evaluate, quality, rank
from recommender.data import SnapshotError, load_snapshot

PACKAGE_DIR = Path(__file__).resolve().parent
ML_DIR = PACKAGE_DIR.parent
DEFAULT_MODELS_DIR = ML_DIR / "models" / "recommender"   # bị gitignore
DEFAULT_PARAMS = {
    "k": 10,
    "seed": 42,
    "n_resamples": 1000,
    "distance_scale_km": 2.0,
    "min_name_df": 3,
    "max_name_df": 0.10,
    "weight_step": 0.25,
    "min_w_q": 0.25,        # điểm đánh giá luôn có trọng số trong model được dùng
}


# ---------- thông tin đi kèm phiên bản ----------

def _git(*args: str) -> str | None:
    """Chạy một lệnh git trong repo; None nếu không có git hoặc không phải repo."""
    try:
        out = subprocess.run(["git", *args], cwd=PACKAGE_DIR, capture_output=True, text=True,
                             check=True)
    except (OSError, subprocess.CalledProcessError):
        return None
    return out.stdout.strip()


def _manifest(version: str, snapshot: Path, hashes: dict, snap_sizes: dict, venue_share: dict,
              shippable: bool, seconds: float) -> dict:
    """Thông tin để truy ngược phiên bản: dữ liệu nào, code nào, lúc nào. Không có ID người review."""
    status = _git("status", "--porcelain")
    return {
        "version": version,
        "snapshot": Path(snapshot).name,            # chỉ tên thư mục, không lộ đường dẫn máy
        "input_hashes": hashes,
        "input_rows": snap_sizes,
        "catalogue_venue_share": venue_share,       # tỉ lệ từng loại quán trong danh mục
        "git_commit": _git("rev-parse", "HEAD"),
        "git_dirty": bool(status) if status is not None else None,   # có thay đổi chưa commit
        "created_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "train_seconds": round(seconds, 1),
        "shippable": shippable,
        "software": {"python": platform.python_version(), "numpy": np.__version__,
                     "pandas": pd.__version__},
    }


# ---------- báo cáo dễ đọc ----------

SYSTEM_NAMES = {"R": "R random", "B1": "B1 popularity", "B2": "B2 popularity + distance",
                "M": "M model"}
METRIC_COLUMNS = ("ndcg@10", "precision@10", "recall@10", "coverage", "diversity")


def _cell(entry: dict) -> str:
    lo, hi = entry["ci95"]
    return f"{entry['value']:.4f} [{lo:.4f}, {hi:.4f}]"


def _metrics_table(block: dict) -> list[str]:
    lines = ["| System | " + " | ".join(METRIC_COLUMNS) + " |",
             "|---|" + "---|" * len(METRIC_COLUMNS)]
    for system, name in SYSTEM_NAMES.items():
        if system in block:
            lines.append(f"| {name} | " + " | ".join(_cell(block[system][m]) for m in METRIC_COLUMNS) + " |")
    return lines + [""]


def _weights(w: dict) -> str:
    return f"w_m {w['w_m']}, w_q {w['w_q']}, w_d {w['w_d']}"


def render_report(version: str, metrics: dict, manifest: dict, params: dict) -> str:
    """Báo cáo Markdown của một phiên bản. Chỉ dùng số liệu tổng hợp trong metrics."""
    ship, users = metrics["ship"], metrics["users"]
    lo, hi = ship["ci95"]
    if ship["shippable"]:
        verdict = (f"**Shippable.** The 95% paired-bootstrap interval of NDCG@10(M) − NDCG@10(B1) "
                   f"is [{lo:.4f}, {hi:.4f}], entirely above 0.")
    else:
        verdict = (f"**Not shippable.** The 95% paired-bootstrap interval of NDCG@10(M) − NDCG@10(B1) "
                   f"is [{lo:.4f}, {hi:.4f}], which is not entirely above 0. Serve B2 instead.")
    free = metrics["tuning"]["M_unconstrained_best"]
    served = next(t for t in metrics["tuning"]["M"]
                  if all(t[k] == metrics["weights"]["M"][k] for k in ("w_m", "w_q", "w_d")))
    vs_b2 = metrics["m_vs_b2"]
    sens = metrics["sensitivity"]["ship"]
    venues = sorted({v for s in metrics["systems"].values() for v in s["venue_share"]})
    catalogue_mix = ", ".join(f"{v} {share:.0%}" for v, share in manifest["catalogue_venue_share"].items())
    lines = [
        f"# Recommender {version}",
        "",
        verdict,
        "",
        "## Data",
        "",
        f"- Snapshot `{manifest['snapshot']}`: {manifest['input_rows']['places']:,} places, "
        f"{manifest['input_rows']['reviews']:,} reviews.",
        f"- Input SHA-256: catalogue `{manifest['input_hashes']['catalogue.csv'][:12]}…`, "
        f"reviews `{manifest['input_hashes']['reviews.csv'][:12]}…`.",
        f"- Evaluated users: **{users['test']:,}** with a held-out place rated ≥ 4 "
        f"({users['test_any']:,} with any held-out review); {users['validation']:,} validation users.",
        f"- Code commit `{manifest['git_commit']}`"
        + (" (with uncommitted changes)" if manifest["git_dirty"] else "") + ".",
        "",
        "## Protocol",
        "",
        "- Each reviewer's latest review date is held out (all reviews on that date); earlier reviews "
        "are the history. Relevant = a held-out place rated ≥ 4.",
        "- Query = location of the latest history place + a profile from the history places "
        "(weighted by rating); candidates = all places the user has not reviewed.",
        f"- Weights are chosen on a validation split (each reviewer's second-latest date), "
        f"never on the test date. K = {metrics['k']}; intervals = {params['n_resamples']} bootstrap "
        f"resamples over users, seed {params['seed']}.",
        "",
        "## Weights",
        "",
        f"- **Served model M:** {_weights(metrics['weights']['M'])} "
        f"(validation NDCG@10 {served['ndcg@10']:.4f}; the grid keeps w_q ≥ {params['min_w_q']} so "
        "the rating always counts).",
        f"- Best without that floor: {_weights(free)} (validation NDCG@10 {free['ndcg@10']:.4f}).",
        f"- Baseline B2: {_weights(metrics['weights']['B2'])}.",
        "",
        "## Test results (relevant = rated ≥ 4)",
        "",
        "Value [95% interval].",
        "",
        *_metrics_table(metrics["systems"]),
        "## Comparisons on NDCG@10 (paired bootstrap)",
        "",
        "| Comparison | Mean difference | 95% interval | Above 0 |",
        "|---|---|---|---|",
        f"| M − B1 (ship rule) | {ship['delta_ndcg@10']:+.4f} | [{lo:.4f}, {hi:.4f}] | {ship['shippable']} |",
        f"| M − B2 (does content add value beyond distance?) | {vs_b2['delta_ndcg@10']:+.4f} | "
        f"[{vs_b2['ci95'][0]:.4f}, {vs_b2['ci95'][1]:.4f}] | {vs_b2['m_better']} |",
        f"| M − B1 with quality from history reviews only (sensitivity) | {sens['delta_ndcg@10']:+.4f} | "
        f"[{sens['ci95'][0]:.4f}, {sens['ci95'][1]:.4f}] | {sens['shippable']} |",
        "",
        "## Variant: relevant = any held-out review",
        "",
        *_metrics_table(metrics["variant_any_rating"]),
        "## Venue share of recommended lists",
        "",
        "| System | " + " | ".join(venues) + " |",
        "|---|" + "---|" * len(venues),
    ]
    for system, name in SYSTEM_NAMES.items():
        share = metrics["systems"][system]["venue_share"]
        lines.append(f"| {name} | " + " | ".join(f"{share.get(v, 0):.1%}" for v in venues) + " |")
    lines += [
        "",
        "## Known limitations",
        "",
        "- Google's rating and review count include the held-out reviews (they cannot be removed). "
        "Both the model and the baselines use them; the sensitivity row above recomputes quality "
        "from history reviews only.",
        "- At most about 5 reviews per place were collected, and places are what Google's search "
        "returned: a biased sample, not every restaurant and café.",
        f"- Catalogue mix: {catalogue_mix}. Compare it with the venue share of each list above.",
        "- B1 (quality only) ignores location, so it recommends the same few places to everyone: a "
        "weak baseline. M − B2 is the stricter comparison.",
        "- Name words that are place names (a ward, a street) act like brand words in similarity.",
        "- Absolute numbers are small because the task is to find the one next place among thousands; "
        "compare systems with each other, not with 1.",
        "",
    ]
    return "\n".join(lines)


# ---------- quy trình chính ----------

def train(snapshot: Path, models_dir: Path = DEFAULT_MODELS_DIR) -> Path:
    """Đánh giá và huấn luyện trên `snapshot`, ghi một thư mục phiên bản mới, trả về đường dẫn của nó."""
    start = time.monotonic()
    snap = load_snapshot(snapshot)          # lỗi dữ liệu dừng ở đây, trước khi ghi bất cứ thứ gì
    params = dict(DEFAULT_PARAMS)

    # Tên phiên bản chỉ phụ thuộc dữ liệu vào, tham số và mã nguồn. Trọng số học được cũng chỉ
    # phụ thuộc ba thứ đó, nên có thể kiểm tra "đã tồn tại" ngay, trước 30+ giây đánh giá.
    version = artifacts.version_id(snap.hashes, params, artifacts.source_hash(PACKAGE_DIR))
    if (Path(models_dir) / version).exists():
        raise FileExistsError(f"version {version} already exists in {models_dir}")

    metrics = evaluate.run_evaluation(snap.places, snap.reviews, params)

    # Model được dùng: toàn bộ danh mục, với trọng số đã chọn trên tập validation.
    weights = metrics["weights"]["M"]
    model = rank.from_places(snap.places, weights, min_name_df=params["min_name_df"],
                             max_name_df=params["max_name_df"])
    ratings = pd.to_numeric(snap.places["rating"], errors="coerce").to_numpy(dtype=np.float64)
    counts = snap.places["review_count"].to_numpy(dtype=np.float64)
    C, m = quality.prior(ratings, counts)
    model_params = {**params, "weights": weights, "quality_prior": {"C": round(C, 6), "m": m}}

    shippable = metrics["ship"]["shippable"]
    venue_share = {v: round(float(x), 4)
                   for v, x in snap.places["venue"].value_counts(normalize=True).sort_index().items()}
    manifest = _manifest(version, snapshot, snap.hashes,
                         {"places": len(snap.places), "reviews": len(snap.reviews)},
                         venue_share, shippable, time.monotonic() - start)
    report = render_report(version, metrics, manifest, model_params)
    return artifacts.write_version(models_dir, version, model=model, places=snap.places,
                                   params=model_params, metrics=metrics, report=report,
                                   manifest=manifest)


# ---------- dòng lệnh ----------

def main(argv=None) -> int:
    parser = argparse.ArgumentParser(prog="python -m recommender.train",
                                     description="Train, evaluate and write a recommender version.")
    parser.add_argument("snapshot", type=Path, help="cleaned snapshot folder, e.g. data/processed/2026-12-09")
    parser.add_argument("--models-dir", type=Path, default=DEFAULT_MODELS_DIR)
    args = parser.parse_args(argv)
    start = time.monotonic()
    try:
        folder = train(args.snapshot, args.models_dir)
    except SnapshotError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    except FileExistsError as error:
        print(f"error: {error}", file=sys.stderr)
        return 1
    metrics = json.loads((folder / "metrics.json").read_text(encoding="utf-8"))
    ndcg = {s: metrics["systems"][s]["ndcg@10"]["value"] for s in ("B1", "B2", "M")}
    print(f"wrote {folder}")
    print(f"NDCG@10  M {ndcg['M']:.4f}  B2 {ndcg['B2']:.4f}  B1 {ndcg['B1']:.4f}  "
          f"(users {metrics['users']['test']})")
    print(f"shippable: {metrics['ship']['shippable']}  "
          f"(M - B1 {metrics['ship']['delta_ndcg@10']:+.4f}, 95% {metrics['ship']['ci95']})")
    print(f"time {time.monotonic() - start:.1f} s")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
