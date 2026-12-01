import { describe, expect, it, vi } from 'vitest';

import { searchRecords } from '../searchRecords';

const api = vi.hoisted(() => ({ requestGraphql: vi.fn() }));

vi.mock('../../requestGraphql', () => ({
  requestGraphql: api.requestGraphql,
}));
vi.mock('../../requireFreshSession', () => ({
  requireFreshSession: vi.fn().mockResolvedValue({}),
}));

describe('searchRecords', () => {
  it('maps search results to record summaries', async () => {
    api.requestGraphql.mockResolvedValue({
      search: {
        edges: [
          {
            node: {
              recordId: 'person-1',
              objectNameSingular: 'person',
              objectLabelSingular: 'Person',
              label: 'Ada Lovelace',
              imageUrl: '',
            },
          },
        ],
      },
    });

    await expect(searchRecords('ada')).resolves.toEqual([
      {
        id: 'person-1',
        objectName: 'person',
        objectLabel: 'Person',
        label: 'Ada Lovelace',
        imageUrl: null,
      },
    ]);
    expect(api.requestGraphql).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { searchInput: 'ada', limit: 20 },
      }),
    );
  });
});
