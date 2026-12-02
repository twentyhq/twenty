import { buildStoredComputedColumnsUpdateStatement } from 'src/engine/twenty-orm/sql/utils/build-stored-computed-columns-update-statement.util';
import {
  mergeWrittenComputedColumnValues,
  writeComputedColumnPasses,
} from 'src/engine/twenty-orm/repository/utils/write-computed-column-passes.util';
import {
  type WorkspaceStoredComputedColumnPass,
  type WorkspaceTableShape,
} from 'src/engine/twenty-orm/table-shape/types/workspace-table-shape.type';

jest.mock(
  'src/engine/twenty-orm/sql/utils/build-stored-computed-columns-update-statement.util',
  () => ({
    ...jest.requireActual(
      'src/engine/twenty-orm/sql/utils/build-stored-computed-columns-update-statement.util',
    ),
    buildStoredComputedColumnsUpdateStatement: jest.fn(),
  }),
);

const buildStatementMock = jest.mocked(
  buildStoredComputedColumnsUpdateStatement,
);

const tableShape = {} as WorkspaceTableShape;
const buildPass = (): WorkspaceStoredComputedColumnPass => ({
  computedColumnShapes: [],
  computedLookupShapes: [],
});
const firstPass = buildPass();
const secondPass = buildPass();
const emptyPass = buildPass();
const sqlByPass = new Map([
  [firstPass, 'UPDATE first'],
  [secondPass, 'UPDATE second'],
]);

describe('writeComputedColumnPasses', () => {
  beforeEach(() => {
    buildStatementMock.mockImplementation(({ storedComputedColumnPass }) =>
      sqlByPass.get(storedComputedColumnPass),
    );
  });

  it('should merge the columns each pass changed into one record per id', async () => {
    const executeRaw = jest.fn(async (sql: string) =>
      sql === 'UPDATE first'
        ? [
            { id: 'one', total: 1 },
            { id: 'two', total: 2 },
          ]
        : [{ id: 'one', label: 'big' }],
    );

    const writtenRecords = await writeComputedColumnPasses({
      tableShape,
      getTableShape: () => tableShape,
      computedColumnPasses: [firstPass, emptyPass, secondPass],
      recordIds: ['one', 'two', 'three'],
      shouldMaintainUpdatedAt: true,
      executeRaw,
    });

    expect(writtenRecords).toEqual([
      { id: 'one', total: 1, label: 'big' },
      { id: 'two', total: 2 },
    ]);
    expect(executeRaw).toHaveBeenCalledTimes(2);
    expect(executeRaw).toHaveBeenNthCalledWith(1, 'UPDATE first', {
      recordIds: ['one', 'two', 'three'],
    });
    expect(executeRaw).toHaveBeenNthCalledWith(2, 'UPDATE second', {
      recordIds: ['one', 'two', 'three'],
    });
    expect(buildStatementMock).toHaveBeenCalledWith(
      expect.objectContaining({ shouldMaintainUpdatedAt: true }),
    );
  });

  it('should not run any statement without records', async () => {
    const executeRaw = jest.fn();

    const writtenRecords = await writeComputedColumnPasses({
      tableShape,
      getTableShape: () => tableShape,
      computedColumnPasses: [firstPass],
      recordIds: [],
      shouldMaintainUpdatedAt: false,
      executeRaw,
    });

    expect(writtenRecords).toEqual([]);
    expect(executeRaw).not.toHaveBeenCalled();
  });
});

describe('mergeWrittenComputedColumnValues', () => {
  const formatRecords = jest.fn((rawRecords) =>
    rawRecords.map((record: Record<string, unknown>) => ({
      ...record,
      formatted: true,
    })),
  );

  it('should overlay the returned columns of written records only', () => {
    const records = mergeWrittenComputedColumnValues({
      records: [
        { id: 'one', name: 'Acme', total: 0 },
        { id: 'two', name: 'Globex', total: 5 },
      ],
      writtenComputedRecords: [{ id: 'one', total: 1, hidden: 'secret' }],
      columnNames: ['name', 'total'],
      formatRecords,
    });

    expect(records).toEqual([
      { id: 'one', name: 'Acme', total: 1, formatted: true },
      { id: 'two', name: 'Globex', total: 5 },
    ]);
  });

  it('should return the records unchanged when nothing was written', () => {
    const records = [{ id: 'one', total: 0 }];

    expect(
      mergeWrittenComputedColumnValues({
        records,
        writtenComputedRecords: [],
        columnNames: ['total'],
        formatRecords,
      }),
    ).toBe(records);
  });
});
