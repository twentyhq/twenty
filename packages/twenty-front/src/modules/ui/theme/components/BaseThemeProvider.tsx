import { type JSX, createContext } from 'react';
import { isWorkspaceAccentColor } from 'twenty-shared/workspace';

// Salesfarce: remove with the theme
import { SalesfarceTheme } from '@/salesfarce/components/SalesfarceTheme';
import { salesfarceIsActiveState } from '@/salesfarce/states/salesfarceIsActiveState';
import { getEffectiveUiScalePercentage } from '@/ui/theme/utils/getEffectiveUiScalePercentage';
import { useSystemColorScheme } from '@/ui/theme/hooks/useSystemColorScheme';
import { persistedColorSchemeState } from '@/ui/theme/states/persistedColorSchemeState';
import { persistedUiScaleStepState } from '@/ui/theme/states/persistedUiScaleStepState';
import { persistedWorkspaceAccentColorState } from '@/ui/theme/states/persistedWorkspaceAccentColorState';
import { persistedWorkspaceUiScaleState } from '@/ui/theme/states/persistedWorkspaceUiScaleState';
import { previewedUiScalePercentageState } from '@/ui/theme/states/previewedUiScalePercentageState';
import { WorkspaceAccentColorPersistEffect } from '@/ui/theme/effect-components/WorkspaceAccentColorPersistEffect';
import { WorkspaceUiScalePersistEffect } from '@/ui/theme/effect-components/WorkspaceUiScalePersistEffect';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { ThemeProvider } from 'twenty-ui/theme';
import { type ColorScheme } from '@/ui/theme/types/ColorScheme';

type BaseThemeProviderProps = {
  children: JSX.Element | JSX.Element[];
};

export const ThemeSchemeContext = createContext<(theme: ColorScheme) => void>(
  () => {},
);

export const BaseThemeProvider = ({ children }: BaseThemeProviderProps) => {
  const [persistedColorScheme, setPersistedColorScheme] = useAtomState(
    persistedColorSchemeState,
  );
  const persistedUiScaleStep = useAtomStateValue(persistedUiScaleStepState);
  // Salesfarce: remove with the theme
  const salesfarceIsActive = useAtomStateValue(salesfarceIsActiveState);
  const persistedWorkspaceAccentColor = useAtomStateValue(
    persistedWorkspaceAccentColorState,
  );
  const persistedWorkspaceUiScale = useAtomStateValue(
    persistedWorkspaceUiScaleState,
  );
  const previewedUiScalePercentage = useAtomStateValue(
    previewedUiScalePercentageState,
  );
  const uiScalePercentage = getEffectiveUiScalePercentage({
    memberUiScale: persistedUiScaleStep,
    workspaceUiScale: persistedWorkspaceUiScale,
  });
  const systemColorScheme = useSystemColorScheme();
  const effectiveColorScheme =
    persistedColorScheme === 'System'
      ? systemColorScheme
      : persistedColorScheme;

  return (
    <ThemeSchemeContext.Provider value={setPersistedColorScheme}>
      {/* Salesfarce: remove with the theme */}
      <SalesfarceTheme isActive={salesfarceIsActive} />
      <WorkspaceAccentColorPersistEffect />
      <WorkspaceUiScalePersistEffect />
      <ThemeProvider
        // Salesfarce: on removal, drop "&& !salesfarceIsActive"
        colorScheme={
          effectiveColorScheme === 'Dark' && !salesfarceIsActive
            ? 'dark'
            : 'light'
        }
        accentColor={
          isWorkspaceAccentColor(persistedWorkspaceAccentColor) &&
          !salesfarceIsActive
            ? persistedWorkspaceAccentColor
            : undefined
        }
        scale={(previewedUiScalePercentage ?? uiScalePercentage) / 100}
      >
        {children}
      </ThemeProvider>
    </ThemeSchemeContext.Provider>
  );
};
