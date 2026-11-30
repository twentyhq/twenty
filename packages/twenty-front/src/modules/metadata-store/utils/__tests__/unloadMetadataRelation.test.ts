import { unloadMetadataRelation } from '@/metadata-store/utils/unloadMetadataRelation';

describe('unloadMetadataRelation', () => {
  it('unloads the relation of the parents not kept', () => {
    expect(
      unloadMetadataRelation({
        relationLoading: {
          company: { views: true },
          person: { views: true },
        },
        relation: 'views',
        parentIdsToKeep: new Set(['company']),
      }),
    ).toEqual({ company: { views: true } });
  });

  it('returns the same object when every parent is kept', () => {
    const relationLoading = { company: { views: true } };

    expect(
      unloadMetadataRelation({
        relationLoading,
        relation: 'views',
        parentIdsToKeep: new Set(['company', 'person']),
      }),
    ).toBe(relationLoading);
  });
});
