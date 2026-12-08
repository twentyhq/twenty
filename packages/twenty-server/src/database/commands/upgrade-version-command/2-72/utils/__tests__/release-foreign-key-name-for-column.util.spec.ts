import { type DataSource } from 'typeorm';

import { releaseForeignKeyNameForColumn } from 'src/database/commands/upgrade-version-command/2-72/utils/release-foreign-key-name-for-column.util';

const buildDataSource = (foreignKeys: { columnName: string }[]) => {
  const query = jest.fn().mockResolvedValueOnce(foreignKeys);
  const dataSource = {
    query,
    namingStrategy: {
      foreignKeyName: (tableName: string, columnNames: string[]) =>
        `FK_${tableName}_${columnNames.join('_')}`,
    },
  } as unknown as DataSource;

  return { dataSource, query };
};

const release = (dataSource: DataSource) =>
  releaseForeignKeyNameForColumn({
    dataSource,
    schemaName: 'workspace_test',
    tableName: 'callRecording',
    columnName: 'callId',
  });

describe('releaseForeignKeyNameForColumn', () => {
  it('renames a foreign key named after the column but set on another one', async () => {
    const { dataSource, query } = buildDataSource([
      { columnName: 'callOldId' },
    ]);

    await expect(release(dataSource)).resolves.toBe(true);
    expect(query).toHaveBeenNthCalledWith(1, expect.any(String), [
      '"workspace_test"."callRecording"',
      'FK_callRecording_callId',
    ]);
    expect(query).toHaveBeenNthCalledWith(
      2,
      'ALTER TABLE "workspace_test"."callRecording" RENAME CONSTRAINT "FK_callRecording_callId" TO "FK_callRecording_callOldId"',
    );
  });

  it('leaves the foreign key of the column itself', async () => {
    const { dataSource, query } = buildDataSource([{ columnName: 'callId' }]);

    await expect(release(dataSource)).resolves.toBe(false);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('does nothing when no foreign key holds the name', async () => {
    const { dataSource, query } = buildDataSource([]);

    await expect(release(dataSource)).resolves.toBe(false);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
