import { getStaleLazyLoadedMetadataRelations } from '@/metadata-store/utils/getStaleLazyLoadedMetadataRelations';

describe('getStaleLazyLoadedMetadataRelations', () => {
  it('returns the relations writing a stale collection', () => {
    expect(getStaleLazyLoadedMetadataRelations(['viewFields'])).toEqual([
      'views',
    ]);
  });

  it('returns nothing when no relation writes a stale collection', () => {
    expect(getStaleLazyLoadedMetadataRelations(['fieldMetadataItems'])).toEqual(
      [],
    );
  });
});
