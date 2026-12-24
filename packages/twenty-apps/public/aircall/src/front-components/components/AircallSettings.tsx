import 'twenty-ui/style.css';
import 'twenty-ui/theme-dark.css';
import 'twenty-ui/theme-light.css';

import styled from '@emotion/styled';
import { useState } from 'react';
import { MetadataApiClient } from 'twenty-client-sdk/metadata';
import { enqueueSnackbar, t, useColorScheme } from 'twenty-sdk/front-component';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { THEME_DARK, THEME_LIGHT, ThemeProvider } from 'twenty-ui/theme';

import { AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY } from 'src/constants/aircall-contact-creation-policy.constant';
import { AircallContactAutoCreationSection } from 'src/front-components/components/AircallContactAutoCreationSection';
import { OnMountEffect } from 'src/front-components/components/OnMountEffect';
import { createSettingsSaveQueue } from 'src/front-components/utils/create-settings-save-queue.util';
import { fetchAircallContactCreationPolicyOrThrow } from 'src/front-components/utils/fetch-aircall-contact-creation-policy-or-throw.util';
import { type AircallContactCreationPolicy } from 'src/types/aircall-contact-creation-policy.type';

const StyledContainer = styled.div`
  box-sizing: border-box;
  width: 100%;

  button svg {
    pointer-events: none;
  }
`;

type AircallSettingsState =
  | { step: 'loading' }
  | { step: 'unavailable' }
  | { step: 'ready'; contactCreationPolicy: AircallContactCreationPolicy };

export const AircallSettings = () => {
  const colorScheme = useColorScheme();
  const [state, setState] = useState<AircallSettingsState>({ step: 'loading' });
  const [settingsSaveQueue] = useState(() =>
    createSettingsSaveQueue<AircallContactCreationPolicy>(),
  );

  const loadSettings = async () => {
    try {
      const contactCreationPolicy =
        await fetchAircallContactCreationPolicyOrThrow();

      if (!settingsSaveQueue.hasPendingSave()) {
        setState({ step: 'ready', contactCreationPolicy });
      }
    } catch {
      setState({ step: 'unavailable' });
    }
  };

  const handleContactCreationPolicyChange = async (
    contactCreationPolicy: AircallContactCreationPolicy,
  ) => {
    setState({ step: 'ready', contactCreationPolicy });

    await settingsSaveQueue.enqueue({
      save: async () => {
        await new MetadataApiClient().mutation({
          updateOneApplicationVariable: {
            __args: {
              key: AIRCALL_CONTACT_CREATION_POLICY_VARIABLE_KEY,
              value: contactCreationPolicy,
            },
          },
        });

        return fetchAircallContactCreationPolicyOrThrow();
      },
      onSaved: (savedPolicy) =>
        setState({ step: 'ready', contactCreationPolicy: savedPolicy }),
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
          <AircallContactAutoCreationSection
            policy={state.contactCreationPolicy}
            onChange={handleContactCreationPolicyChange}
          />
        )}
      </StyledContainer>
    </ThemeProvider>
  );
};
