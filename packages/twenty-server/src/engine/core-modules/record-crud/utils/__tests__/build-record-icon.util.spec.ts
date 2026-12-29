import { buildRecordIcon } from 'src/engine/core-modules/record-crud/utils/build-record-icon.util';

const AVATAR_GLYPH = {
  iconName: 'IconRocket',
  iconColor: 'blue',
  emoji: null,
  backgroundColor: 'sky',
};

describe('buildRecordIcon', () => {
  it('should carry the image alone when the record has one', () => {
    expect(
      buildRecordIcon({
        url: 'https://example.com/logo.png',
        avatarGlyph: AVATAR_GLYPH,
      }),
    ).toEqual({
      url: 'https://example.com/logo.png',
      iconName: null,
      iconColor: null,
      emoji: null,
      backgroundColor: null,
    });
  });

  it('should carry the glyph when the record has no image', () => {
    expect(buildRecordIcon({ url: '', avatarGlyph: AVATAR_GLYPH })).toEqual({
      url: null,
      ...AVATAR_GLYPH,
    });
  });

  it('should be null when the record has neither', () => {
    expect(buildRecordIcon({ url: null, avatarGlyph: null })).toBeNull();
  });
});
