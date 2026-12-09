import { isDefined } from 'twenty-sdk/utils';
import { describe, expect, it, vi } from 'vitest';

import { createMissingRecordsOrThrow } from 'src/logic-functions/utils/create-missing-records-or-throw.util';

const RECORDS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

const isDeletedFilter = (filter: { deletedAt?: { is: 'NOT_NULL' } }) =>
  isDefined(filter.deletedAt);

const buildFindIds = ({
  activeIds,
  deletedIds,
}: {
  activeIds: string[];
  deletedIds: string[];
}) =>
  vi.fn(async (filter: { deletedAt?: { is: 'NOT_NULL' } }) =>
    isDeletedFilter(filter) ? deletedIds : activeIds,
  );

describe('createMissingRecordsOrThrow', () => {
  it('should create only records that do not exist and were not deleted', async () => {
    const createRecords = vi.fn().mockResolvedValue(undefined);

    await expect(
      createMissingRecordsOrThrow({
        records: RECORDS,
        findIds: buildFindIds({ activeIds: ['a'], deletedIds: ['b'] }),
        createRecords,
      }),
    ).resolves.toBe(1);
    expect(createRecords).toHaveBeenCalledExactlyOnceWith([{ id: 'c' }]);
  });

  it('should create nothing when every record is already there', async () => {
    const createRecords = vi.fn();

    await expect(
      createMissingRecordsOrThrow({
        records: RECORDS,
        findIds: buildFindIds({ activeIds: ['a', 'b', 'c'], deletedIds: [] }),
        createRecords,
      }),
    ).resolves.toBe(0);
    expect(createRecords).not.toHaveBeenCalled();
  });

  it('should accept a failed create when another webhook created the records', async () => {
    const findIds = vi
      .fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(['a', 'b', 'c'])
      .mockResolvedValueOnce([]);

    await expect(
      createMissingRecordsOrThrow({
        records: RECORDS,
        findIds,
        createRecords: vi.fn().mockRejectedValue(new Error('duplicate key')),
      }),
    ).resolves.toBe(0);
  });

  it('should rethrow when the records are still missing after a failed create', async () => {
    await expect(
      createMissingRecordsOrThrow({
        records: RECORDS,
        findIds: buildFindIds({ activeIds: [], deletedIds: [] }),
        createRecords: vi.fn().mockRejectedValue(new Error('server down')),
      }),
    ).rejects.toThrow('server down');
  });
});
