import { getRecordSummaryAvatarGlyph } from '@/object-record/utils/getRecordSummaryAvatarGlyph';

describe('getRecordSummaryAvatarGlyph', () => {
  it('returns the icon or the emoji with its colors', () => {
    expect(
      getRecordSummaryAvatarGlyph({
        iconName: 'IconRocket',
        iconColor: 'blue',
        emoji: null,
        backgroundColor: 'sky',
      }),
    ).toEqual({
      iconName: 'IconRocket',
      iconColor: 'blue',
      emoji: null,
      backgroundColor: 'sky',
    });
    expect(getRecordSummaryAvatarGlyph({ emoji: '🚀' })).toEqual({
      iconName: null,
      iconColor: null,
      emoji: '🚀',
      backgroundColor: null,
    });
  });

  it('drops a color that is not a tag color', () => {
    expect(
      getRecordSummaryAvatarGlyph({
        iconName: 'IconRocket',
        iconColor: 'not-a-color',
      })?.iconColor,
    ).toBe(null);
  });

  it('returns undefined without an icon or an emoji', () => {
    expect(getRecordSummaryAvatarGlyph(null)).toBeUndefined();
    expect(
      getRecordSummaryAvatarGlyph({ iconName: null, backgroundColor: 'sky' }),
    ).toBeUndefined();
  });
});
