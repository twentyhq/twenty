import { computeDisplayedMetadataRelationParentIds } from '@/metadata-store/utils/computeDisplayedMetadataRelationParentIds';

describe('computeDisplayedMetadataRelationParentIds', () => {
  it('dedupes the displayed parent ids and lists those without the relation', () => {
    expect(
      computeDisplayedMetadataRelationParentIds({
        parentIds: ['company', undefined, 'person', '', null, 'company'],
        isRelationLoaded: (parentId) => parentId === 'company',
      }),
    ).toEqual({
      displayedParentIds: ['company', 'person'],
      parentIdsWithoutRelation: ['person'],
    });
  });
});
