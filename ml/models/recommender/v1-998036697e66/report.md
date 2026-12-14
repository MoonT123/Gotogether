# Recommender v1-998036697e66

**Shippable.** The 95% paired-bootstrap interval of NDCG@10(M) − NDCG@10(B1) is [0.0253, 0.0399], entirely above 0.

## Data

- Snapshot `2026-12-09`: 5,173 places, 23,258 reviews.
- Input SHA-256: catalogue `a46e35bc6183…`, reviews `eacb9e8b4f72…`.
- Evaluated users: **1,453** with a held-out place rated ≥ 4 (1,621 with any held-out review); 488 validation users.
- Code commit `f383f384186c023c071944915f9b12fdc1bf6914`.

## Protocol

- Each reviewer's latest review date is held out (all reviews on that date); earlier reviews are the history. Relevant = a held-out place rated ≥ 4.
- Query = location of the latest history place + a profile from the history places (weighted by rating); candidates = all places the user has not reviewed.
- Weights are chosen on a validation split (each reviewer's second-latest date), never on the test date. K = 10; intervals = 1000 bootstrap resamples over users, seed 42.

## Weights

- **Served model M:** w_m 0.25, w_q 0.25, w_d 0.5 (validation NDCG@10 0.0224; the grid keeps w_q ≥ 0.25 so the rating always counts).
- Best without that floor: w_m 0.25, w_q 0.0, w_d 0.75 (validation NDCG@10 0.0237).
- Baseline B2: w_m 0.0, w_q 0.25, w_d 0.75.

## Test results (relevant = rated ≥ 4)

Value [95% interval].

| System | ndcg@10 | precision@10 | recall@10 | coverage | diversity |
|---|---|---|---|---|---|
| R random | 0.0014 [0.0002, 0.0032] | 0.0003 [0.0001, 0.0006] | 0.0028 [0.0007, 0.0055] | 0.9416 [0.9309, 0.9524] | 0.7666 [0.7616, 0.7716] |
| B1 popularity | 0.0005 [0.0000, 0.0013] | 0.0001 [0.0000, 0.0003] | 0.0014 [0.0000, 0.0034] | 0.0021 [0.0019, 0.0021] | 0.9049 [0.9049, 0.9050] |
| B2 popularity + distance | 0.0265 [0.0203, 0.0332] | 0.0055 [0.0043, 0.0068] | 0.0527 [0.0416, 0.0641] | 0.8670 [0.8501, 0.8828] | 0.7546 [0.7483, 0.7604] |
| M model | 0.0330 [0.0257, 0.0405] | 0.0067 [0.0054, 0.0081] | 0.0641 [0.0523, 0.0777] | 0.8206 [0.8056, 0.8348] | 0.5210 [0.5090, 0.5333] |

## Comparisons on NDCG@10 (paired bootstrap)

| Comparison | Mean difference | 95% interval | Above 0 |
|---|---|---|---|
| M − B1 (ship rule) | +0.0324 | [0.0253, 0.0399] | True |
| M − B2 (does content add value beyond distance?) | +0.0064 | [0.0022, 0.0111] | True |
| M − B1 with quality from history reviews only (sensitivity) | +0.0315 | [0.0246, 0.0389] | True |

## Variant: relevant = any held-out review

| System | ndcg@10 | precision@10 | recall@10 | coverage | diversity |
|---|---|---|---|---|---|
| R random | 0.0012 [0.0002, 0.0028] | 0.0002 [0.0001, 0.0005] | 0.0025 [0.0006, 0.0049] | 0.9582 [0.9490, 0.9685] | 0.7663 [0.7613, 0.7712] |
| B1 popularity | 0.0005 [0.0000, 0.0013] | 0.0001 [0.0000, 0.0003] | 0.0012 [0.0000, 0.0031] | 0.0021 [0.0021, 0.0021] | 0.9050 [0.9049, 0.9050] |
| B2 popularity + distance | 0.0260 [0.0201, 0.0326] | 0.0054 [0.0044, 0.0067] | 0.0517 [0.0417, 0.0636] | 0.8877 [0.8715, 0.9034] | 0.7549 [0.7493, 0.7608] |
| M model | 0.0314 [0.0251, 0.0384] | 0.0064 [0.0052, 0.0076] | 0.0613 [0.0503, 0.0729] | 0.8494 [0.8347, 0.8627] | 0.5242 [0.5128, 0.5359] |

## Venue share of recommended lists

| System | bubble tea | café | restaurant |
|---|---|---|---|
| R random | 0.0% | 54.1% | 45.8% |
| B1 popularity | 0.0% | 30.0% | 70.0% |
| B2 popularity + distance | 0.0% | 53.5% | 46.5% |
| M model | 0.0% | 70.2% | 29.8% |

## Known limitations

- Google's rating and review count include the held-out reviews (they cannot be removed). Both the model and the baselines use them; the sensitivity row above recomputes quality from history reviews only.
- At most about 5 reviews per place were collected, and places are what Google's search returned: a biased sample, not every restaurant and café.
- Catalogue mix: bubble tea 0%, café 54%, restaurant 46%. Compare it with the venue share of each list above.
- B1 (quality only) ignores location, so it recommends the same few places to everyone: a weak baseline. M − B2 is the stricter comparison.
- Name words that are place names (a ward, a street) act like brand words in similarity.
- Absolute numbers are small because the task is to find the one next place among thousands; compare systems with each other, not with 1.
