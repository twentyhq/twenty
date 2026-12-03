export const buildCalendarEventForeignKeysWithoutIndexQuery = (
  schemaName: string,
): string => `SELECT DISTINCT
  foreign_key."oid"::text AS "foreignKeyId",
  referencing_table."relname" AS "tableName",
  referencing_column."attname" AS "columnName"
FROM pg_trigger foreign_key_trigger
INNER JOIN pg_constraint foreign_key
  ON foreign_key."oid" = foreign_key_trigger."tgconstraint"
INNER JOIN pg_class referencing_table
  ON referencing_table."oid" = foreign_key."conrelid"
INNER JOIN pg_attribute referencing_column
  ON referencing_column."attrelid" = foreign_key."conrelid"
  AND referencing_column."attnum" = foreign_key."conkey"[1]
WHERE foreign_key_trigger."tgrelid" = to_regclass('"${schemaName}"."calendarEvent"')
  AND foreign_key."confrelid" = foreign_key_trigger."tgrelid"
  AND foreign_key."contype" = 'f'
  AND NOT EXISTS (
    SELECT 1
    FROM pg_index table_index
    INNER JOIN pg_class index_relation
      ON index_relation."oid" = table_index."indexrelid"
    WHERE table_index."indrelid" = foreign_key."conrelid"
      AND table_index."indkey"[0] = foreign_key."conkey"[1]
      AND table_index."indisvalid"
      AND table_index."indpred" IS NULL
      AND NOT starts_with(index_relation."relname", $1)
  )`;
