import { clsx } from 'clsx';
import React from 'react';

import { isDefined } from '@ui/utilities/utils/isDefined';

import { computeThemeFromCss } from './internal/computeThemeFromCss';
import { getAccentCssVariables } from './internal/getAccentCssVariables';
import { getAccentThemeTokens } from './internal/getAccentThemeTokens';
import { getThemeContext } from './internal/getThemeContext';
import { getThemeScopeContext } from './internal/getThemeScopeContext';
import { resolveExplicitTheme } from './internal/resolveExplicitTheme';
import { type ThemeContextType } from './internal/ThemeContextType';
import { type ThemeProviderProps } from './ThemeProviderProps';
import { type ThemeType } from './themeTypes';

const applyColorSchemeClass = (colorScheme: 'light' | 'dark') => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (!root?.classList) return;
  root.classList.toggle('dark', colorScheme === 'dark');
  root.classList.toggle('light', colorScheme === 'light');
};

export const ThemeProvider = ({
  children,
  colorScheme,
  accentColor,
  applyToRoot = true,
  overrides,
  className,
  scale,
  theme: providedTheme,
}: ThemeProviderProps) => {
  const ThemeContext = getThemeContext();
  const ThemeScopeContext = getThemeScopeContext();
  const isScoped = isDefined(overrides) || !applyToRoot;

  const parentThemeContext = React.useContext(ThemeContext);
  const resolvedAccentColor = accentColor ?? parentThemeContext.accentColor;
  const resolvedProvidedTheme = React.useMemo(
    () =>
      isDefined(providedTheme)
        ? resolveExplicitTheme(providedTheme)
        : undefined,
    [providedTheme],
  );
  const inheritedExplicitTheme =
    resolvedProvidedTheme ?? parentThemeContext.explicitTheme;
  const explicitTheme = React.useMemo(
    () =>
      isDefined(inheritedExplicitTheme) && isDefined(resolvedAccentColor)
        ? {
            ...inheritedExplicitTheme,
            accent: getAccentThemeTokens({
              theme: inheritedExplicitTheme,
              accentColor: resolvedAccentColor,
              colorScheme,
            }),
          }
        : inheritedExplicitTheme,
    [inheritedExplicitTheme, resolvedAccentColor, colorScheme],
  );
  const hasExplicitTheme = isDefined(explicitTheme);

  const wrapperRef = React.useRef<HTMLDivElement>(null);

  const [cssTheme, setCssTheme] = React.useState<ThemeType | undefined>(() => {
    if (applyToRoot) {
      applyColorSchemeClass(colorScheme);
    }
    return hasExplicitTheme ? undefined : computeThemeFromCss();
  });
  const [scopeContainer, setScopeContainer] =
    React.useState<HTMLElement | null>(null);

  const overridesKey = isDefined(overrides) ? JSON.stringify(overrides) : '';

  React.useLayoutEffect(() => {
    if (
      typeof document === 'undefined' ||
      isScoped ||
      !isDefined(accentColor)
    ) {
      return;
    }

    const rootStyle = document.documentElement.style;
    const accentCssVariables = getAccentCssVariables({
      accentColor,
      colorScheme,
    });

    for (const [cssVariable, value] of Object.entries(accentCssVariables)) {
      rootStyle.setProperty(cssVariable, value);
    }

    return () => {
      for (const cssVariable of Object.keys(accentCssVariables)) {
        rootStyle.removeProperty(cssVariable);
      }
    };
  }, [accentColor, colorScheme, isScoped]);

  React.useLayoutEffect(() => {
    if (applyToRoot) {
      applyColorSchemeClass(colorScheme);
    }

    if (!hasExplicitTheme) {
      setCssTheme(
        computeThemeFromCss(
          isScoped ? (wrapperRef.current ?? undefined) : undefined,
        ),
      );
    }

    setScopeContainer(isScoped ? wrapperRef.current : null);
  }, [
    colorScheme,
    resolvedAccentColor,
    applyToRoot,
    isScoped,
    overridesKey,
    hasExplicitTheme,
    parentThemeContext.theme,
  ]);

  // The interface scale preference is consumed by the root zoom rule in the
  // app stylesheet through --t-scale-user, which only reads from the html
  // element, so scoped providers ignore the prop instead of writing a value
  // nothing consumes. Computed styles stay unzoomed, so no theme recompute is
  // needed when the value changes. The cleanup is only registered from the
  // branch that set the property, so a provider mounted without a scale can
  // never clear a value another provider owns.
  React.useLayoutEffect(() => {
    if (typeof document === 'undefined' || isScoped || !isDefined(scale)) {
      return;
    }

    const scaleTarget = document.documentElement;

    scaleTarget.style.setProperty('--t-scale-user', String(scale));

    return () => {
      scaleTarget.style.removeProperty('--t-scale-user');
    };
  }, [scale, isScoped]);

  const theme = explicitTheme ?? cssTheme ?? parentThemeContext.theme;

  const contextValue = React.useMemo<ThemeContextType>(
    () => ({
      theme,
      colorScheme,
      explicitTheme,
      accentColor: resolvedAccentColor,
    }),
    [theme, colorScheme, explicitTheme, resolvedAccentColor],
  );

  if (!isScoped) {
    return (
      <ThemeContext.Provider value={contextValue}>
        {children}
      </ThemeContext.Provider>
    );
  }

  const scopedAccentColor =
    accentColor ?? (applyToRoot ? undefined : parentThemeContext.accentColor);

  const scopeStyle = {
    ...(isDefined(scopedAccentColor)
      ? getAccentCssVariables({
          accentColor: scopedAccentColor,
          colorScheme,
        })
      : {}),
    ...overrides,
  } as React.CSSProperties;

  return (
    <ThemeContext.Provider value={contextValue}>
      <ThemeScopeContext.Provider value={scopeContainer}>
        <div
          ref={wrapperRef}
          className={clsx(applyToRoot ? undefined : colorScheme, className)}
          style={{ display: 'contents', ...scopeStyle }}
        >
          {children}
        </div>
      </ThemeScopeContext.Provider>
    </ThemeContext.Provider>
  );
};
