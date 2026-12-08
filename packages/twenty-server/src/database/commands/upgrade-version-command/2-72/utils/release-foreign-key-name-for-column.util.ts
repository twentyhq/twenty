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
  const foreignKeys = await dataSource.query<
    { name: string; columnName: string }[]
  >(
    `SELECT c.conname AS "name", a.attname AS "columnName"
     FROM pg_constraint c
     JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = c.conkey[1]
     WHERE c.conrelid = to_regclass($1)
       AND c.contype = 'f'`,
    [qualifiedTableName],
  );
  const columnNameByForeignKeyName = new Map(
    foreignKeys.map((foreignKey) => [foreignKey.name, foreignKey.columnName]),
  );
  const renames: { from: string; to: string }[] = [];
  let columnNameToRelease = columnName;

  // The name a foreign key moves to can itself be held by another renamed relation
  while (true) {
    const foreignKeyName = dataSource.namingStrategy.foreignKeyName(tableName, [
      columnNameToRelease,
    ]);
    const holderColumnName = columnNameByForeignKeyName.get(foreignKeyName);

    if (
      !isDefined(holderColumnName) ||
      holderColumnName === columnNameToRelease
    ) {
      break;
    }

    columnNameByForeignKeyName.delete(foreignKeyName);
    renames.unshift({
      from: foreignKeyName,
      to: dataSource.namingStrategy.foreignKeyName(tableName, [
        holderColumnName,
      ]),
    });
    columnNameToRelease = holderColumnName;
  }

  for (const { from, to } of renames) {
    await dataSource.query(
      `ALTER TABLE ${qualifiedTableName} RENAME CONSTRAINT ${escapeIdentifier(from)} TO ${escapeIdentifier(to)}`,
    );
  }

  return renames.length > 0;
};
