import { pruneMetadataRelationLoading } from '@/metadata-store/utils/pruneMetadataRelationLoading';

describe('pruneMetadataRelationLoading', () => {
  it('drops the ids that no longer exist', () => {
    expect(
      pruneMetadataRelationLoading({
        relationLoading: {
          company: { views: true },
          deletedObject: { views: true },
        },
        existingIds: new Set(['company']),
      }),
    ).toEqual({ company: { views: true } });
  });

  it('returns the same object when every id still exists', () => {
    const relationLoading = { company: { views: true } };

    expect(
      pruneMetadataRelationLoading({
        relationLoading,
        existingIds: new Set(['company', 'person']),
      }),
    ).toBe(relationLoading);
  });
});
