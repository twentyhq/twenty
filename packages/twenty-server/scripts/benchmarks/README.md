# Grouped record pages

Run the PostgreSQL microbenchmark from the repository root against an idle local database.

```sh
psql -X -d postgres -f packages/twenty-server/scripts/benchmarks/grouped-record-pages.sql
```

The script uses temporary objects inside one transaction and rolls it back. It generates 100,000 synthetic rows across 17 groups, including soft-deleted rows and ties in the sort column. A persisted score stands in for a stored formula. Each group needs eight rows plus one extra row to determine `hasNextPage`.

| Strategy | Page selection |
| --- | --- |
| `separate` | One ordered query per group, executed serially inside PostgreSQL |
| `lateral` | One statement with an ordered, limited subquery for each group |
| `ranked` | One statement ranking matching rows within each group using `row_number()` |

The benchmark runs a broad filter and a selective filter, first without an index and then with a partial index on `(group_id, position, id)` for active rows. Each case warms up once, rotates strategy order across nine measured runs and checks the full ordered ID sequence against the separate queries. The output shows the median milliseconds for all groups together.

Compare strategies within each case. A matching index can let a per-group scan stop early. A selective filter can favor scanning once across all groups. The timings exclude parallel requests, network round trips, GraphQL execution, permission filters, relation loading and group-header aggregation. The ranked query isolates page selection and omits the JSON aggregation used by Kanban. Use these measurements to compare SQL plans before testing a candidate with real dashboard traffic.
