\set ON_ERROR_STOP on

BEGIN;
SET LOCAL search_path = pg_temp, pg_catalog;
SET LOCAL jit = off;
SET LOCAL plan_cache_mode = force_custom_plan;
SET LOCAL work_mem = '8MB';

CREATE TEMP TABLE records AS
SELECT
    n AS id,
    1 + n % 17 AS group_id,
    hashint4(-n) & 127 AS position,
    abs(hashint4(n)::bigint) % 10000 AS stored_score,
    md5(n::text) AS title,
    CASE WHEN n % 50 = 0 THEN DATE '2026-01-01' END AS deleted_at
FROM generate_series(1, 100000) AS source(n);

ANALYZE records;

-- Each group needs eight rows and a ninth row to determine hasNextPage.
CREATE FUNCTION pg_temp.fetch_pages(strategy text, minimum_score integer)
RETURNS SETOF pg_temp.records LANGUAGE plpgsql AS $$
BEGIN
    CASE strategy
        WHEN 'separate' THEN
            FOR requested_group IN 1..17 LOOP
                RETURN QUERY
                    SELECT * FROM records
                    WHERE group_id = requested_group
                      AND stored_score >= minimum_score AND deleted_at IS NULL
                    ORDER BY position, id LIMIT 9;
            END LOOP;

        WHEN 'lateral' THEN
            RETURN QUERY
                SELECT page.*
                FROM generate_series(1, 17) AS groups(requested_group)
                CROSS JOIN LATERAL (
                    SELECT * FROM records
                    WHERE group_id = requested_group
                      AND stored_score >= minimum_score AND deleted_at IS NULL
                    ORDER BY position, id LIMIT 9
                ) AS page
                ORDER BY page.group_id, page.position, page.id;

        WHEN 'ranked' THEN
            RETURN QUERY
                SELECT id, group_id, position, stored_score, title, deleted_at
                FROM (
                    SELECT *, row_number() OVER (
                        PARTITION BY group_id ORDER BY position, id
                    ) AS row_in_group
                    FROM records
                    WHERE group_id BETWEEN 1 AND 17
                      AND stored_score >= minimum_score AND deleted_at IS NULL
                ) AS ranked
                WHERE row_in_group <= 9
                ORDER BY group_id, position, id;
    END CASE;
END;
$$;

CREATE TEMP TABLE samples (
    indexed boolean,
    minimum_score integer,
    strategy text,
    rows_returned integer,
    elapsed_ms numeric
);

DO $$
DECLARE
    strategies text[] := ARRAY['separate', 'lateral', 'ranked'];
    strategy text;
    indexed boolean;
    minimum_score integer;
    started_at timestamptz;
    elapsed_ms numeric;
    actual_ids integer[];
    expected_ids integer[];
BEGIN
    FOREACH indexed IN ARRAY ARRAY[false, true] LOOP
        IF indexed THEN
            CREATE INDEX ON records (group_id, position, id) WHERE deleted_at IS NULL;
        END IF;
        FOREACH minimum_score IN ARRAY ARRAY[2000, 9999] LOOP
            FOR sample IN 0..9 LOOP
                FOR step IN 0..2 LOOP
                    strategy := strategies[1 + (sample + step) % 3];
                    started_at := clock_timestamp();
                    SELECT array_agg(id ORDER BY ordinality) INTO actual_ids
                    FROM pg_temp.fetch_pages(strategy, minimum_score) WITH ORDINALITY;
                    elapsed_ms := extract(epoch FROM clock_timestamp() - started_at) * 1000;

                    IF sample = 0 AND step = 0 THEN
                        expected_ids := actual_ids;
                    ELSIF actual_ids IS DISTINCT FROM expected_ids THEN
                        RAISE EXCEPTION 'Ordered IDs differ for %, score >= %, indexed %',
                            strategy, minimum_score, indexed;
                    END IF;

                    IF sample > 0 THEN
                        INSERT INTO samples VALUES (
                            indexed, minimum_score, strategy, cardinality(actual_ids), elapsed_ms
                        );
                    END IF;
                END LOOP;
            END LOOP;
        END LOOP;
    END LOOP;
END;
$$;

SELECT indexed, minimum_score, strategy, rows_returned,
       round(percentile_cont(0.5) WITHIN GROUP (ORDER BY elapsed_ms)::numeric, 3) AS median_ms
FROM samples
GROUP BY indexed, minimum_score, strategy, rows_returned
ORDER BY indexed, minimum_score, strategy;

ROLLBACK;
