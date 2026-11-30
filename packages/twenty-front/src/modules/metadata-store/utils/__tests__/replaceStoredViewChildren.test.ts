import { replaceStoredViewChildren } from '@/metadata-store/utils/replaceStoredViewChildren';

describe('replaceStoredViewChildren', () => {
  it('keeps children of kept views and appends the added ones', () => {
    expect(
      replaceStoredViewChildren({
        storedViewChildren: [
          { id: 'kept', viewId: 'company-view' },
          { id: 'dropped', viewId: 'person-view' },
        ],
        viewIdsKeepingChildren: new Set(['company-view']),
        addedViewChildren: [{ id: 'added', viewId: 'person-view' }],
      }).map((viewChild) => viewChild.id),
    ).toEqual(['kept', 'added']);
  });

  it('only filters when no children are added', () => {
    expect(
      replaceStoredViewChildren({
        storedViewChildren: [{ id: 'dropped', viewId: 'person-view' }],
        viewIdsKeepingChildren: new Set(),
      }),
    ).toEqual([]);
  });
});
