# Data dictionary: HCMC restaurant catalogue

The cleaner (`python -m catalogue.clean <snapshot_dir>`) writes two files to `ml/data/processed/<snapshot date>/`.
The snapshot of 2026-12-09 is published in this repository; newer snapshots stay local unless they are added on purpose.

Conventions for both files:
- CSV, UTF-8 without BOM, `\n` line ends, the header row first.
- A missing value is an **empty field**. The data-quality report counts missing values per column.
- A tag column holds sorted, unique tags joined with `;` (for example `cơm tấm;phở`), or is empty.
- Rows are sorted (catalogue by `place_key`; reviews by `place_id`, then `review_id`), so two runs on the same snapshot give byte-identical files.

## catalogue.csv

One row per place (restaurant, café or bubble-tea shop) inside the agreed zones.

| Field | Type | Meaning | Allowed values | Source |
|---|---|---|---|---|
| `place_key` | text | Unique, stable key of the row | `place_id`, else `cid:<cid>`, else `data_id:<data_id>`; never empty | derived |
| `place_id` | text | Google place ID | may be empty when `cid` or `data_id` is used as the key | `place_id` |
| `cid` | text | Google customer ID (numeric text) | may be empty | `cid` |
| `data_id` | text | Google Maps data ID (`0x…:0x…`) | may be empty | `data_id` |
| `name` | text | Name of the place, as shown on Google Maps | never empty | `title` |
| `category` | text | Google's main category, in Vietnamese | a category mapped to *keep* in `mappings/categories.csv` | `category` |
| `venue` | text | Kind of place | `restaurant`, `café`, `bubble tea` | `mappings/categories.csv` |
| `cuisine_tags` | tag list | Cuisine taken from the category | the `cuisine` vocabulary of `mappings/categories.csv` (e.g. `phở`, `korean`); often empty | `mappings/categories.csv` |
| `dietary_tags` | tag list | Dietary tag taken from the category | `chay`; usually empty | `mappings/categories.csv` |
| `tags_from_name` | tag list | Tags found as whole words in the name; a guess, kept apart from the category tags | the tags of `mappings/name_keywords.csv` | `title` + `mappings/name_keywords.csv` |
| `zone` | text | Zone whose box contains the place (the first listed one if two boxes touch) | a zone id of `zones.json` (`Z1`, `Z2`, `Z3`) | `latitude`, `longitude` + `zones.json` |
| `latitude` | decimal | Latitude, WGS84 degrees, 7 decimals | inside the zone's box | `latitude` |
| `longitude` | decimal | Longitude, WGS84 degrees, 7 decimals | inside the zone's box | `longitude` |
| `rating` | decimal | Average Google rating, 1 decimal | 1.0–5.0, or empty | `review_rating` |
| `review_count` | integer | Number of Google reviews | ≥ 0, or empty | `review_count` |
| `reviews_per_rating` | JSON text | Star histogram, e.g. `{"1": 3, …, "5": 90}`; kept as-is | as given by Google; not validated | `reviews_per_rating` |
| `address` | text | Address line; kept as-is | as given by Google | `address` |
| `complete_address` | JSON text | Address parts (borough, street, city…); kept as-is | as given by Google; not validated | `complete_address` |
| `phone` | text | Business phone number; kept as-is | as given by Google | `phone` |
| `website` | text | Business website; kept as-is | as given by Google | `website` |
| `open_hours` | JSON text | Opening hours per weekday; kept as-is | as given by Google; not validated | `open_hours` |
| `link` | text | Google Maps URL of the place | as given by Google | `link` |
| `source` | text | Where the row comes from | `google_maps_scrape` | constant |
| `scraped_at` | date | Collection campaign date (`YYYY-MM-DD`): the day the campaign started. A zone may have been scraped a day or two later; the exact times are in the local provenance record | the snapshot folder name | snapshot folder |

## reviews.csv

One row per Google review of a place in `catalogue.csv` (at most about 5 per place). It holds real reviewer IDs, so it is never loaded into a shared database or returned by an API.

| Field | Type | Meaning | Allowed values | Source |
|---|---|---|---|---|
| `place_id` | text | The reviewed place; joins to `catalogue.place_id` | a `place_id` present in `catalogue.csv` | review's place |
| `review_id` | text | Google review ID, unique in the file | never empty | review `review_id` |
| `reviewer_id` | text | Google contributor ID (the digits of `/contrib/<id>`), not hashed | digits, or empty | review author URL |
| `rating` | integer | Stars given by the reviewer | 1–5, or empty | review `Rating` |
| `text` | text | Review text as written; may be empty (stars only) | any | review `Description` |
| `posted_at` | date | UTC date the review was posted (`YYYY-MM-DD`) | a valid date, or empty | review `posted_at_unix_micros` |
| `language` | text | Language code of the review | e.g. `vi`, `en`; may be empty | review `language` |

Not kept from Google: reviewer names, profile pictures, review photos, owner replies, e-mails and owner details (the sanitizer removes them right after each collection run, then deletes the scraper's raw file).
