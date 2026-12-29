import { CHRISTMAS_APPEARANCE_VALUE } from '@/christmas/constants/ChristmasAppearanceValue';
import { christmasIsActiveState } from '@/christmas/states/christmasIsActiveState';
import { christmasEnter } from '@/christmas/utils/christmasEnter';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type UseChristmasColorSchemeProps<ColorSchemeValue extends string> = {
  colorScheme: ColorSchemeValue;
  setColorScheme: (value: ColorSchemeValue) => Promise<void>;
};

export const useChristmasColorScheme = <ColorSchemeValue extends string>({
  colorScheme,
  setColorScheme,
}: UseChristmasColorSchemeProps<ColorSchemeValue>) => {
  const christmasIsActive = useAtomStateValue(christmasIsActiveState);

  const setChristmasColorScheme = async (
    value: ColorSchemeValue | typeof CHRISTMAS_APPEARANCE_VALUE,
  ) => {
    if (value === CHRISTMAS_APPEARANCE_VALUE) {
      christmasEnter();
      return;
    }

    await setColorScheme(value);
  };

  return {
    colorScheme: christmasIsActive ? CHRISTMAS_APPEARANCE_VALUE : colorScheme,
    setColorScheme: setChristmasColorScheme,
  };
};
