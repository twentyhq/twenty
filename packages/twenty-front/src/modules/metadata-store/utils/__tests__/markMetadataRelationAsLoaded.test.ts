import { markMetadataRelationAsLoaded } from '@/metadata-store/utils/markMetadataRelationAsLoaded';

describe('markMetadataRelationAsLoaded', () => {
  it('marks the relation of new parents and keeps the others', () => {
    expect(
      markMetadataRelationAsLoaded({
        relationLoading: { company: { views: true }, person: { views: false } },
        relation: 'views',
        parentIds: ['person', 'opportunity'],
      }),
    ).toEqual({
      company: { views: true },
      person: { views: true },
      opportunity: { views: true },
    });
  });

  it('returns the same object when the relation is already loaded', () => {
    const relationLoading = { company: { views: true } };

    expect(
      markMetadataRelationAsLoaded({
        relationLoading,
        relation: 'views',
        parentIds: ['company'],
      }),
    ).toBe(relationLoading);
  });
});
