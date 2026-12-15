import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen, waitFor } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { SignInUpTwoFactorAuthentication } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthentication';
import { loginTokenState } from '@/auth/states/loginTokenState';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { twoFactorAuthenticationProvisioningUriComponentState } from '@/auth/states/twoFactorAuthenticationProvisioningUriComponentState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const mockInitiateCurrentUserWorkspaceOtpProvisioning = jest.fn();

jest.mock(
  '@/settings/two-factor-authentication/hooks/useCurrentUserWorkspaceTwoFactorAuthentication',
  () => ({
    useCurrentUserWorkspaceTwoFactorAuthentication: () => ({
      initiateCurrentUserWorkspaceOtpProvisioning:
        mockInitiateCurrentUserWorkspaceOtpProvisioning,
    }),
  }),
);

jest.mock('@/domain-manager/hooks/useOrigin', () => ({
  useOrigin: () => ({ origin: 'https://apple.twenty.com' }),
}));

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => jest.fn(),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: jest.fn() }),
}));

dynamicActivate(SOURCE_LOCALE);

const renderTwoFactorAuthentication = () =>
  render(
    <JotaiProvider store={jotaiStore}>
      <ThemeProvider colorScheme="light">
        <I18nProvider i18n={i18n}>
          <SignInUpTwoFactorAuthentication />
        </I18nProvider>
      </ThemeProvider>
    </JotaiProvider>,
  );

describe('SignInUpTwoFactorAuthentication', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    jotaiStore.set(
      signInUpStepState.atom,
      SignInUpStep.TwoFactorAuthenticationProvision,
    );
  });

  it('does not show the authenticator provisioned for a previous login', async () => {
    jotaiStore.set(
      twoFactorAuthenticationProvisioningUriComponentState.atomFamily({
        instanceId: 'previous-login-token',
      }),
      'otpauth://totp/Twenty:previous@example.com?secret=PREVIOUS',
    );
    jotaiStore.set(loginTokenState.atom, 'login-token');
    mockInitiateCurrentUserWorkspaceOtpProvisioning.mockReturnValue(
      new Promise(() => undefined),
    );

    renderTwoFactorAuthentication();

    await waitFor(() =>
      expect(
        mockInitiateCurrentUserWorkspaceOtpProvisioning,
      ).toHaveBeenCalledTimes(1),
    );
    expect(
      mockInitiateCurrentUserWorkspaceOtpProvisioning,
    ).toHaveBeenCalledWith({
      variables: {
        loginToken: 'login-token',
        origin: 'https://apple.twenty.com',
      },
    });
    expect(
      screen.queryByRole('button', { name: 'Copy Setup Key' }),
    ).not.toBeInTheDocument();
  });
});
