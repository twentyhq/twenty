import 'twenty-ui/style.css';
import 'twenty-ui/theme-dark.css';
import 'twenty-ui/theme-light.css';

import styled from '@emotion/styled';
import { useState } from 'react';
import { enqueueSnackbar, t, useColorScheme } from 'twenty-sdk/front-component';
import { InlineBanner } from 'twenty-ui/components/feedback';
import {
  THEME_DARK,
  THEME_LIGHT,
  ThemeProvider,
  themeCssVariables,
} from 'twenty-ui/theme';

import { AlloContactAutoCreationSection } from 'src/front-components/components/AlloContactAutoCreationSection';
import { AlloContactSyncSection } from 'src/front-components/components/AlloContactSyncSection';
import { AlloPeopleMatchingSection } from 'src/front-components/components/AlloPeopleMatchingSection';
import { AlloSettingsSkeleton } from 'src/front-components/components/AlloSettingsSkeleton';
import { OnMountEffect } from 'src/front-components/components/OnMountEffect';
import { createSettingsSaveQueue } from 'src/front-components/utils/create-settings-save-queue.util';
import { fetchAlloSettingsOrThrow } from 'src/front-components/utils/fetch-allo-settings-or-throw.util';
import { updateAlloSettingsOrThrow } from 'src/front-components/utils/update-allo-settings-or-throw.util';
import { type AlloSettings as AlloSettingsValues } from 'src/types/allo-settings.type';

const StyledContainer = styled.div`
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: ${() => themeCssVariables.spacing[8]};
  width: 100%;

  button svg {
    pointer-events: none;
  }
`;

type AlloSettingsState =
  | { step: 'loading' }
  | { step: 'unavailable' }
  | { step: 'ready'; settings: AlloSettingsValues };

export const AlloSettings = () => {
  const colorScheme = useColorScheme();
  const [state, setState] = useState<AlloSettingsState>({ step: 'loading' });
  const [settingsSaveQueue] = useState(() =>
    createSettingsSaveQueue<AlloSettingsValues>(),
  );

  const loadSettings = async () => {
    try {
      const settings = await fetchAlloSettingsOrThrow();

      if (!settingsSaveQueue.hasPendingSave()) {
        setState({ step: 'ready', settings });
      }
    } catch {
      setState({ step: 'unavailable' });
    }
  };

  const handleSettingsChange = async (update: Partial<AlloSettingsValues>) => {
    setState((current) =>
      current.step === 'ready'
        ? { step: 'ready', settings: { ...current.settings, ...update } }
        : current,
    );

    await settingsSaveQueue.enqueue({
      save: () => updateAlloSettingsOrThrow(update),
      onSaved: (settings) => setState({ step: 'ready', settings }),
      onFailed: async (hasPendingSave) => {
        enqueueSnackbar({
          message: t('Could not save Allo settings. Try again.'),
          variant: 'error',
        });

        if (!hasPendingSave) {
          await loadSettings();
        }
      },
    });
  };

  return (
    <ThemeProvider
      colorScheme={colorScheme}
      theme={colorScheme === 'dark' ? THEME_DARK : THEME_LIGHT}
    >
      <StyledContainer>
        <OnMountEffect onMount={loadSettings} />
        {state.step === 'loading' && <AlloSettingsSkeleton />}
        {state.step === 'unavailable' && (
          <InlineBanner
            layout="compact"
            status="error"
            action={
              <InlineBanner.Action onClick={loadSettings}>
                {t('Retry')}
              </InlineBanner.Action>
            }
          >
            {t('Could not load Allo settings.')}
          </InlineBanner>
        )}
        {state.step === 'ready' && (
          <>
            <AlloContactAutoCreationSection
              policy={state.settings.contactCreationPolicy}
              onChange={(contactCreationPolicy) =>
                handleSettingsChange({ contactCreationPolicy })
              }
            />
            <AlloPeopleMatchingSection
              isNameMatchingEnabled={state.settings.isNameMatchingEnabled}
              onChange={(isNameMatchingEnabled) =>
                handleSettingsChange({ isNameMatchingEnabled })
              }
            />
            <AlloContactSyncSection
              isContactSyncEnabled={state.settings.isContactSyncEnabled}
              onChange={(isContactSyncEnabled) =>
                handleSettingsChange({ isContactSyncEnabled })
              }
            />
          </>
        )}
      </StyledContainer>
    </ThemeProvider>
  );
};
