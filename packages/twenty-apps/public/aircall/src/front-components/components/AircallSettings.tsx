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

import { AircallContactAutoCreationSection } from 'src/front-components/components/AircallContactAutoCreationSection';
import { AircallPeopleMatchingSection } from 'src/front-components/components/AircallPeopleMatchingSection';
import { OnMountEffect } from 'src/front-components/components/OnMountEffect';
import { createSettingsSaveQueue } from 'src/front-components/utils/create-settings-save-queue.util';
import { fetchAircallSettingsOrThrow } from 'src/front-components/utils/fetch-aircall-settings-or-throw.util';
import { updateAircallSettingsOrThrow } from 'src/front-components/utils/update-aircall-settings-or-throw.util';
import { type AircallSettings as AircallSettingsValues } from 'src/types/aircall-settings.type';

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

type AircallSettingsState =
  | { step: 'loading' }
  | { step: 'unavailable' }
  | { step: 'ready'; settings: AircallSettingsValues };

export const AircallSettings = () => {
  const colorScheme = useColorScheme();
  const [state, setState] = useState<AircallSettingsState>({ step: 'loading' });
  const [settingsSaveQueue] = useState(() =>
    createSettingsSaveQueue<AircallSettingsValues>(),
  );

  const loadSettings = async () => {
    try {
      const settings = await fetchAircallSettingsOrThrow();

      if (!settingsSaveQueue.hasPendingSave()) {
        setState({ step: 'ready', settings });
      }
    } catch {
      setState({ step: 'unavailable' });
    }
  };

  const handleSettingsChange = async (
    update: Partial<AircallSettingsValues>,
  ) => {
    setState((current) =>
      current.step === 'ready'
        ? { step: 'ready', settings: { ...current.settings, ...update } }
        : current,
    );

    await settingsSaveQueue.enqueue({
      save: () => updateAircallSettingsOrThrow(update),
      onSaved: (settings) => setState({ step: 'ready', settings }),
      onFailed: async (hasPendingSave) => {
        enqueueSnackbar({
          message: t('Could not save Aircall settings. Try again.'),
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
            {t('Could not load Aircall settings.')}
          </InlineBanner>
        )}
        {state.step === 'ready' && (
          <>
            <AircallContactAutoCreationSection
              policy={state.settings.contactCreationPolicy}
              onChange={(contactCreationPolicy) =>
                handleSettingsChange({ contactCreationPolicy })
              }
            />
            <AircallPeopleMatchingSection
              isNameMatchingEnabled={state.settings.isNameMatchingEnabled}
              onChange={(isNameMatchingEnabled) =>
                handleSettingsChange({ isNameMatchingEnabled })
              }
            />
          </>
        )}
      </StyledContainer>
    </ThemeProvider>
  );
};
