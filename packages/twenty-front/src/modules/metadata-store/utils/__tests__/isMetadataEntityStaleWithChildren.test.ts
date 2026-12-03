import { isMetadataEntityStaleWithChildren } from '@/metadata-store/utils/isMetadataEntityStaleWithChildren';

describe('isMetadataEntityStaleWithChildren', () => {
  it('is stale when one of its one-to-many children is stale', () => {
    expect(
      isMetadataEntityStaleWithChildren({
        metadataEntityKey: 'views',
        staleEntityKeys: ['viewSorts'],
      }),
    ).toBe(true);
  });

  it('is stale through a grandchild', () => {
    expect(
      isMetadataEntityStaleWithChildren({
        metadataEntityKey: 'objectMetadataItems',
        staleEntityKeys: ['viewFields'],
      }),
    ).toBe(true);
  });

  it('ignores unrelated entities', () => {
    expect(
      isMetadataEntityStaleWithChildren({
        metadataEntityKey: 'views',
        staleEntityKeys: ['pageLayouts', 'objectMetadataItems'],
      }),
    ).toBe(false);
  });
});
