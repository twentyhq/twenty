import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GraphqlRequestError } from '../../../errors/GraphqlRequestError';
import { OBJECT_METADATA_ITEMS } from '../../../testing/objectMetadataFixtures';
import { fetchRecordDetails } from '../fetchRecordDetails';

const api = vi.hoisted(() => ({
  fetchObjectMetadata: vi.fn(),
  requestGraphql: vi.fn(),
}));

vi.mock('../../metadata/fetchObjectMetadata', () => ({
  fetchObjectMetadata: api.fetchObjectMetadata,
}));
vi.mock('../../requestGraphql', () => ({
  requestGraphql: api.requestGraphql,
}));
vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: vi.fn().mockResolvedValue({}),
}));

const RECORD_ID = '20202020-0000-4000-8000-000000000001';

const person = {
  id: RECORD_ID,
  name: { firstName: 'Ada', lastName: 'Lovelace' },
};

describe('fetchRecordDetails', () => {
  beforeEach(() => {
    api.fetchObjectMetadata.mockResolvedValue(OBJECT_METADATA_ITEMS);
    api.requestGraphql.mockReset();
  });

  it('falls back to the name when a field cannot be read', async () => {
    api.requestGraphql
      .mockRejectedValueOnce(
        new GraphqlRequestError({ message: 'Forbidden', code: 'FORBIDDEN' }),
      )
      .mockResolvedValueOnce({ person });

    const details = await fetchRecordDetails({
      objectName: 'person',
      recordId: RECORD_ID,
    });

    expect(details.summary.label).toBe('Ada Lovelace');
    expect(api.requestGraphql).toHaveBeenCalledTimes(2);
  });

  it('reports other failures instead of hiding them', async () => {
    api.requestGraphql.mockRejectedValueOnce(new Error('Network down'));

    await expect(
      fetchRecordDetails({ objectName: 'person', recordId: RECORD_ID }),
    ).rejects.toThrow('Network down');
    expect(api.requestGraphql).toHaveBeenCalledTimes(1);
  });

  it('refuses a record id that is not a UUID', async () => {
    await expect(
      fetchRecordDetails({ objectName: 'person', recordId: '1" } }' }),
    ).rejects.toThrow('This record cannot be shown here.');
    expect(api.requestGraphql).not.toHaveBeenCalled();
  });

  it('says when the record no longer exists', async () => {
    api.requestGraphql.mockResolvedValueOnce({ person: null });

    await expect(
      fetchRecordDetails({ objectName: 'person', recordId: RECORD_ID }),
    ).rejects.toThrow('This record no longer exists.');
  });
});
