import { isObjectLayoutTabHidden } from '@/settings/data-model/object-details/utils/isObjectLayoutTabHidden';

describe('isObjectLayoutTabHidden', () => {
  it.each([
    [{ nameSingular: 'person', isRemote: false }, false],
    [{ nameSingular: 'dashboard', isRemote: false }, true],
    [{ nameSingular: 'invoice', isRemote: true }, true],
  ])('returns the Layout visibility for %o', (objectMetadataItem, expected) => {
    expect(isObjectLayoutTabHidden(objectMetadataItem)).toBe(expected);
  });
});
