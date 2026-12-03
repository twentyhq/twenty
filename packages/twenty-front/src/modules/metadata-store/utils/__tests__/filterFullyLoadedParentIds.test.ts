import { filterFullyLoadedParentIds } from '@/metadata-store/utils/filterFullyLoadedParentIds';

describe('filterFullyLoadedParentIds', () => {
  it('keeps only the parent ids accepted for each relation', () => {
    expect(
      filterFullyLoadedParentIds({
        fullyLoadedRelations: {
          viewFields: ['view-1', 'view-2'],
          viewSorts: ['view-1'],
        },
        isKept: ({ relationName, parentId }) =>
          relationName !== 'viewFields' || parentId !== 'view-1',
      }),
    ).toEqual({ viewFields: ['view-2'], viewSorts: ['view-1'] });
  });
});
