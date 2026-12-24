import { getIconPickerMatchingIconKeys } from '@/ui/input/utils/getIconPickerMatchingIconKeys';

const ICON_KEYS = ['IconRocket', 'IconRocketOff', 'IconHeart', 'IconStar'];

describe('getIconPickerMatchingIconKeys', () => {
  it('should keep the icons that match the search, best match first', () => {
    expect(
      getIconPickerMatchingIconKeys({
        iconKeys: ICON_KEYS,
        search: 'rocket off',
      }),
    ).toEqual(['IconRocketOff']);

    expect(
      getIconPickerMatchingIconKeys({ iconKeys: ICON_KEYS, search: 'rocket' }),
    ).toEqual(['IconRocket', 'IconRocketOff']);
  });

  it('should move the selected icon first when it matches', () => {
    expect(
      getIconPickerMatchingIconKeys({
        iconKeys: ICON_KEYS,
        search: '',
        selectedIconKey: 'IconStar',
      }),
    ).toEqual(['IconStar', 'IconRocket', 'IconRocketOff', 'IconHeart']);

    expect(
      getIconPickerMatchingIconKeys({
        iconKeys: ICON_KEYS,
        search: 'heart',
        selectedIconKey: 'IconStar',
      }),
    ).toEqual(['IconHeart']);
  });
});
