import { releaseForeignKeyNameForColumn } from 'src/database/commands/upgrade-version-command/2-72/utils/release-foreign-key-name-for-column.util';

const buildDataSource = (
  foreignKeys: { name: string; columnName: string }[],
) => {
  const query = jest.fn().mockResolvedValueOnce(foreignKeys);
  const dataSource = {
    query,
    namingStrategy: {
      foreignKeyName: (tableName: string, columnNames: string[]) =>
        `FK_${tableName}_${columnNames.join('_')}`,
    },
  };

  return { dataSource, query };
};

const release = (
  dataSource: ReturnType<typeof buildDataSource>['dataSource'],
) =>
  releaseForeignKeyNameForColumn({
    dataSource,
    schemaName: 'workspace_test',
    tableName: 'callRecording',
    columnName: 'callId',
  });

const getRenameQueries = (query: jest.Mock) =>
  query.mock.calls.slice(1).map(([sql]) => sql);

describe('releaseForeignKeyNameForColumn', () => {
  it('renames a foreign key named after the column but set on another one', async () => {
    const { dataSource, query } = buildDataSource([
      { name: 'FK_callRecording_callId', columnName: 'callOldId' },
    ]);

    await expect(release(dataSource)).resolves.toBe(true);
    expect(query).toHaveBeenNthCalledWith(1, expect.any(String), [
      '"workspace_test"."callRecording"',
    ]);
    expect(getRenameQueries(query)).toEqual([
      'ALTER TABLE "workspace_test"."callRecording" RENAME CONSTRAINT "FK_callRecording_callId" TO "FK_callRecording_callOldId"',
    ]);
  });

  it('first frees the name the foreign key moves to when another renamed relation holds it', async () => {
    const { dataSource, query } = buildDataSource([
      { name: 'FK_callRecording_callId', columnName: 'otherId' },
      { name: 'FK_callRecording_otherId', columnName: 'callOldId' },
    ]);

    await expect(release(dataSource)).resolves.toBe(true);
    expect(getRenameQueries(query)).toEqual([
      'ALTER TABLE "workspace_test"."callRecording" RENAME CONSTRAINT "FK_callRecording_otherId" TO "FK_callRecording_callOldId"',
      'ALTER TABLE "workspace_test"."callRecording" RENAME CONSTRAINT "FK_callRecording_callId" TO "FK_callRecording_otherId"',
    ]);
  });

  it('leaves the foreign key of the column itself', async () => {
    const { dataSource, query } = buildDataSource([
      { name: 'FK_callRecording_callId', columnName: 'callId' },
    ]);

    await expect(release(dataSource)).resolves.toBe(false);
    expect(query).toHaveBeenCalledTimes(1);
  });

  it('does nothing when no foreign key holds the name', async () => {
    const { dataSource, query } = buildDataSource([
      { name: 'FK_callRecording_personId', columnName: 'personId' },
    ]);

    await expect(release(dataSource)).resolves.toBe(false);
    expect(query).toHaveBeenCalledTimes(1);
  });
});
