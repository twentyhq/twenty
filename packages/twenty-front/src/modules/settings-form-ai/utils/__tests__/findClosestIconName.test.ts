import { findClosestIconName } from '@/settings-form-ai/utils/findClosestIconName';

const ICON_NAMES = [
  'IconWorld',
  'IconWorldWww',
  'IconSpace',
  'IconSpaceOff',
  'IconTextSpellcheck',
  'IconListCheck',
  'IconBrandX',
  'IconBrandYoutube',
  'IconABOff',
  'IconMail',
];

describe('findClosestIconName', () => {
  it('keeps an icon that exists', () => {
    expect(
      findClosestIconName({
        requestedIconName: 'IconWorldWww',
        iconNames: ICON_NAMES,
      }),
    ).toBe('IconWorldWww');
  });

  it('falls back to the real icon that shares the most words', () => {
    expect(
      findClosestIconName({
        requestedIconName: 'IconSpaceNo',
        iconNames: ICON_NAMES,
      }),
    ).toBe('IconSpace');
    expect(
      findClosestIconName({
        requestedIconName: 'IconWorldGlobe',
        iconNames: ICON_NAMES,
      }),
    ).toBe('IconWorld');
  });

  it('matches an icon whose name differs only in case', () => {
    expect(
      findClosestIconName({
        requestedIconName: 'IconBrandYouTube',
        iconNames: ICON_NAMES,
      }),
    ).toBe('IconBrandYoutube');
  });

  it('ignores icons that share only a modifier word', () => {
    expect(
      findClosestIconName({
        requestedIconName: 'IconEmailOff',
        iconNames: ICON_NAMES,
      }),
    ).toBeNull();
  });

  it('finds nothing when no word matches', () => {
    expect(
      findClosestIconName({
        requestedIconName: 'IconBanana',
        iconNames: ICON_NAMES,
      }),
    ).toBeNull();
  });
});
