import { unloadMetadataRelations } from '@/metadata-store/utils/unloadMetadataRelations';

describe('unloadMetadataRelations', () => {
  it('removes the relations from every id and drops ids left empty', () => {
    expect(
      unloadMetadataRelations({
        relationLoading: {
          company: { views: true, fieldMetadataItems: true },
          person: { views: true },
        },
        relations: ['views'],
      }),
    ).toEqual({ company: { fieldMetadataItems: true } });
  });

  it('returns the same object when no id has the relations', () => {
    const relationLoading = { company: { fieldMetadataItems: true } };

    expect(
      unloadMetadataRelations({ relationLoading, relations: ['views'] }),
    ).toBe(relationLoading);
  });
});
