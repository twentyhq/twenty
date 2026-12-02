import { type ThemeColor } from '../constants/MainColorNames';
import { type ThemeType } from '../themeTypes';
import { ACCENT_SCALE_STEPS } from './AccentScaleSteps';
import { ACCENT_TRANSPARENT_STEP_BY_COLOR_SCHEME } from './AccentTransparentStepByColorScheme';

export const getAccentThemeTokens = ({
  theme,
  accentColor,
  colorScheme,
}: {
  theme: Pick<ThemeType, 'accent' | 'color'>;
  accentColor: ThemeColor;
  colorScheme: 'light' | 'dark';
}): ThemeType['accent'] => {
  const accentTokens = { ...theme.accent };

  for (const [accentKey, step] of ACCENT_SCALE_STEPS) {
    accentTokens[accentKey] = theme.color[`${accentColor}${step}`];
  }

  accentTokens.transparent =
    theme.color.transparent[
      `${accentColor}${ACCENT_TRANSPARENT_STEP_BY_COLOR_SCHEME[colorScheme]}`
    ];

  return accentTokens;
};
