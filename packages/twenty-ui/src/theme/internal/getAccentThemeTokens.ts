import { type ThemeColor } from '../constants/MainColorNames';
import { type ThemeType } from '../themeTypes';
import { ACCENT_SCALE_STEP_BY_CSS_VARIABLE } from './AccentScaleStepByCssVariable';
import { ACCENT_TRANSPARENT_STEP_BY_COLOR_SCHEME } from './AccentTransparentStepByColorScheme';

const ACCENT_CSS_VARIABLE_PREFIX = '--t-accent-';

type AccentScaleStep =
  (typeof ACCENT_SCALE_STEP_BY_CSS_VARIABLE)[keyof typeof ACCENT_SCALE_STEP_BY_CSS_VARIABLE];

export const getAccentThemeTokens = ({
  theme,
  accentColor,
  colorScheme,
}: {
  theme: ThemeType;
  accentColor: ThemeColor;
  colorScheme: 'light' | 'dark';
}): ThemeType['accent'] => {
  const accentTokens = { ...theme.accent };

  for (const [cssVariable, step] of Object.entries(
    ACCENT_SCALE_STEP_BY_CSS_VARIABLE,
  ) as [string, AccentScaleStep][]) {
    const accentKey = cssVariable.slice(
      ACCENT_CSS_VARIABLE_PREFIX.length,
    ) as keyof ThemeType['accent'];

    accentTokens[accentKey] = theme.color[`${accentColor}${step}`];
  }

  accentTokens.transparent =
    theme.color.transparent[
      `${accentColor}${ACCENT_TRANSPARENT_STEP_BY_COLOR_SCHEME[colorScheme]}`
    ];

  return accentTokens;
};
