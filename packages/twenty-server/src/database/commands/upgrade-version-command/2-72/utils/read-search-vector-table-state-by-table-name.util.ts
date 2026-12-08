import { IDENTIFIER_MAX_CHAR_LENGTH } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { SEARCH_VECTOR_FIELD } from 'src/engine/metadata-modules/search-field-metadata/constants/search-vector-field.constants';

export type SearchVectorTableState = {
  isLabelWeighted: boolean;
  estimatedRowCount: number;
};

export const readSearchVectorTableStateByTableName = async ({
  dataSource,
  schemaName,
  tableNames,
}: {
  dataSource: DataSource;
  schemaName: string;
  tableNames: string[];
}): Promise<Map<string, SearchVectorTableState>> => {
  const rows = await dataSource.query<
    {
      tableName: string;
      isLabelWeighted: boolean;
      estimatedRowCount: number;
    }[]
  >(
    `SELECT c.relname AS "tableName",
            pg_get_expr(d.adbin, d.adrelid) LIKE '%setweight(%' AS "isLabelWeighted",
            c.reltuples AS "estimatedRowCount"
     FROM pg_class c
     JOIN pg_namespace n ON n.oid = c.relnamespace
     JOIN pg_attribute a ON a.attrelid = c.oid
     JOIN pg_attrdef d ON d.adrelid = a.attrelid AND d.adnum = a.attnum
     WHERE n.nspname = $1
       AND c.relname = ANY($2)
       AND c.relkind IN ('r', 'p')
       AND a.attname = $3
       AND NOT a.attisdropped`,
    [schemaName, tableNames, SEARCH_VECTOR_FIELD.name],
  );

  const searchVectorTableStateByStoredTableName = new Map(
    rows.map(({ tableName, isLabelWeighted, estimatedRowCount }) => [
      tableName,
      { isLabelWeighted, estimatedRowCount: Number(estimatedRowCount) },
    ]),
  );

  return new Map(
    tableNames.flatMap((tableName) => {
      const searchVectorTableState =
        searchVectorTableStateByStoredTableName.get(
          tableName.slice(0, IDENTIFIER_MAX_CHAR_LENGTH),
        );

      return isDefined(searchVectorTableState)
        ? [[tableName, searchVectorTableState] as const]
        : [];
    }),
  );
};
