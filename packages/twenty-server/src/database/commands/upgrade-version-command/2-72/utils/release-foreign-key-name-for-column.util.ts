import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

// A renamed relation keeps its foreign key name, which blocks a new relation on the freed column
export const releaseForeignKeyNameForColumn = async ({
  dataSource,
  schemaName,
  tableName,
  columnName,
}: {
  dataSource: Pick<DataSource, 'query'> & {
    namingStrategy: Pick<DataSource['namingStrategy'], 'foreignKeyName'>;
  };
  schemaName: string;
  tableName: string;
  columnName: string;
}): Promise<boolean> => {
  const qualifiedTableName = `${escapeIdentifier(schemaName)}.${escapeIdentifier(tableName)}`;
  const foreignKeyName = dataSource.namingStrategy.foreignKeyName(tableName, [
    columnName,
  ]);
  const [foreignKey] = await dataSource.query<{ columnName: string }[]>(
    `SELECT a.attname AS "columnName"
     FROM pg_constraint c
     JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
     WHERE c.conrelid = to_regclass($1)
       AND c.contype = 'f'
       AND c.conname = $2`,
    [qualifiedTableName, foreignKeyName],
  );

  if (!isDefined(foreignKey) || foreignKey.columnName === columnName) {
    return false;
  }

  await dataSource.query(
    `ALTER TABLE ${qualifiedTableName} RENAME CONSTRAINT ${escapeIdentifier(foreignKeyName)} TO ${escapeIdentifier(
      dataSource.namingStrategy.foreignKeyName(tableName, [
        foreignKey.columnName,
      ]),
    )}`,
  );

  return true;
};
