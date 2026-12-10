"""Báo cáo chất lượng dữ liệu (chỉ có số liệu tổng hợp).

Báo cáo CHỈ được dựng từ dict số liệu mà clean_snapshot trả về, không bao giờ từ các bảng.
Vì vậy nó không thể vô tình hiện tên quán, ID người review hay nội dung review: chúng không tới được đây.
"""

REMOVED_LABELS = {
    "no_key": "no place_id, cid or data_id",
    "duplicate": "same place seen again",
    "no_name": "no name",
    "bad_coordinates": "latitude/longitude not a valid number",
    "outside_zones": "outside every zone",
    "category_drop": "category mapped to drop (C14)",
    "category_unmapped": "category unmapped or empty (see below)",
}
REVIEWS_REMOVED_LABELS = {
    "no_review_id": "empty review_id",
    "place_not_in_catalogue": "its place is not in the catalogue",
    "duplicate": "same review_id seen again",
}
KNOWN_LIMITATIONS = [
    "No price level: Google Maps returned none in the pilots (C10).",
    "Closed places are not filtered: the scraper's `status` field holds amenities (C11).",
    "At most about 5 reviews per place are collected, so the reviews are a small sample (P-20).",
    "Places are what Google's search returned for two queries in three zones: a biased sample, "
    "not a census of every restaurant and café.",
]


def table(header: tuple[str, str], items) -> list[str]:
    lines = [f"| {header[0]} | {header[1]} |", "|---|---:|"]
    lines += [f"| {key} | {value} |" for key, value in items]
    return lines + [""]


def percent(share) -> str:
    return "n/a" if share is None else f"{share:.1%}"


def five(summary) -> str:
    if summary is None:
        return "n/a"
    return ", ".join(f"{k} {v:g}" for k, v in summary.items())


def render_report(numbers: dict) -> str:
    """Đổi số liệu thành Markdown. Không bao giờ có tên, ID người review hay nội dung review."""
    n, d = numbers, numbers["distributions"]
    lines = [
        f"# Data-quality report: snapshot {n['scraped_at']}",
        "",
        "Aggregate numbers only (spec 002 C7): no place names, reviewer IDs or review text.",
        "Each removed row is counted once, under the first rule it fails (plan D11 order).",
        "",
        "## Places",
        "",
    ]
    lines += table(("", "rows"), [("in", n["places_in"]), ("out (catalogue.csv)", n["places_out"]),
                                  ("removed", sum(n["removed"].values()))])
    lines += ["### Removed, per rule", ""]
    lines += table(("rule", "rows"),
                   [(f"`{k}`: {REMOVED_LABELS.get(k, k)}", v) for k, v in n["removed"].items()])
    lines += ["### Places per zone", ""]
    lines += table(("zone", "places"), n["per_zone"].items())

    lines += ["### Unmapped categories (excluded; add them to `mappings/categories.csv`)", ""]
    if n["unmapped_categories"]:
        lines += table(("category", "places"),
                       [(c if c else "(empty)", v) for c, v in n["unmapped_categories"].items()])
    else:
        lines += ["None.", ""]

    lines += ["### Values present but unusable (written as missing)", ""]
    lines += table(("field", "rows"), n["invalid"].items())
    lines += ["### Missing values per column (empty fields in catalogue.csv)", ""]
    lines += table(("column", "empty"), [(f"`{c}`", v) for c, v in n["missing"].items()])

    lines += ["### Distributions", "",
              f"- Places with at least one cuisine tag from their category: "
              f"{percent(n['share_with_cuisine_tag'])}",
              f"- Review count: {five(d['review_count'])}",
              ""]
    lines += ["Rating:", ""] + table(("band", "places"), d["rating"].items())
    for key, title in (("venue", "Venue"), ("cuisine_tags", "Cuisine tags (category)"),
                       ("dietary_tags", "Dietary tags (category)"),
                       ("tags_from_name", "Tags from the name (separate field, C5)")):
        lines += [f"{title}:", ""]
        lines += table(("tag", "places"), d[key].items()) if d[key] else ["None.", ""]

    lines += ["## Reviews", ""]
    lines += table(("", "reviews"), [("in", n["reviews_in"]), ("out (reviews.csv)", n["reviews_out"]),
                                     ("removed", sum(n["reviews_removed"].values()))])
    lines += ["### Removed, per rule", ""]
    lines += table(("rule", "reviews"), [(f"`{k}`: {REVIEWS_REMOVED_LABELS.get(k, k)}", v)
                                         for k, v in n["reviews_removed"].items()])
    lines += ["### Values present but unusable (written as missing)", ""]
    lines += table(("field", "reviews"), n["reviews_invalid"].items())
    lines += ["### Reviewers (counts only, never an ID)", ""]
    lines += table(("", "count"), [("reviewers", n["reviewers"]),
                                   ("reviewers with reviews of 2+ places", n["reviewers_2plus"])])
    lines += [f"Reviews per catalogue place: {five(n['reviews_per_place'])}", ""]

    lines += ["## Known limitations", ""] + [f"- {item}" for item in KNOWN_LIMITATIONS] + [""]
    return "\n".join(lines)
