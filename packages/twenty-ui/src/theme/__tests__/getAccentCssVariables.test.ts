import { isString } from '@sniptt/guards';
import { describe, expect, it } from 'vitest';

import { THEME_DARK } from '../constants/ThemeDark';
import { THEME_LIGHT } from '../constants/ThemeLight';
import { getAccentCssVariables } from '../internal/getAccentCssVariables';
import { getAccentThemeTokens } from '../internal/getAccentThemeTokens';

const THEME_BY_COLOR_SCHEME = { light: THEME_LIGHT, dark: THEME_DARK };

const getPaletteValueByReference = (
  theme: typeof THEME_LIGHT | typeof THEME_DARK,
) =>
  new Map<string, string>([
    ...Object.entries(theme.color)
      .filter((entry): entry is [string, string] => isString(entry[1]))
      .map(([colorKey, value]): [string, string] => [
        `var(--t-color-${colorKey})`,
        value,
      ]),
    ...Object.entries(theme.color.transparent).map(
      ([colorKey, value]): [string, string] => [
        `var(--t-color-transparent-${colorKey})`,
        value,
      ],
    ),
  ]);

describe('accent palettes', () => {
  it.each(['light', 'dark'] as const)(
    'reproduces the default accent tokens from the blue palette in %s mode',
    (colorScheme) => {
      const theme = THEME_BY_COLOR_SCHEME[colorScheme];

      expect(
        getAccentThemeTokens({ theme, accentColor: 'blue', colorScheme }),
      ).toEqual(theme.accent);
    },
  );

  it.each(['light', 'dark'] as const)(
    'points every accent CSS variable at the accent token value in %s mode',
    (colorScheme) => {
      const theme = THEME_BY_COLOR_SCHEME[colorScheme];
      const paletteValueByReference = getPaletteValueByReference(theme);
      const accentTokens = new Map(
        Object.entries(
          getAccentThemeTokens({ theme, accentColor: 'red', colorScheme }),
        ),
      );
      const accentCssVariables = Object.entries(
        getAccentCssVariables({ accentColor: 'red', colorScheme }),
      );

      expect(accentCssVariables).toHaveLength(accentTokens.size);

      for (const [cssVariable, reference] of accentCssVariables) {
        expect(paletteValueByReference.get(reference)).toBe(
          accentTokens.get(cssVariable.replace('--t-accent-', '')),
        );
      }
    },
  );
});
