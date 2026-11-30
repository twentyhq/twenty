import { markMetadataRelationsAsLoaded } from '@/metadata-store/utils/markMetadataRelationsAsLoaded';

describe('markMetadataRelationsAsLoaded', () => {
  it('marks the relations of new ids and keeps the other relations', () => {
    expect(
      markMetadataRelationsAsLoaded({
        relationLoading: { company: { views: true }, person: { views: false } },
        ids: ['person', 'opportunity'],
        relations: ['views'],
      }),
    ).toEqual({
      company: { views: true },
      person: { views: true },
      opportunity: { views: true },
    });
  });

  it('returns the same object when every relation is already loaded', () => {
    const relationLoading = { company: { views: true } };

    expect(
      markMetadataRelationsAsLoaded({
        relationLoading,
        ids: ['company'],
        relations: ['views'],
      }),
    ).toBe(relationLoading);
  });
});
