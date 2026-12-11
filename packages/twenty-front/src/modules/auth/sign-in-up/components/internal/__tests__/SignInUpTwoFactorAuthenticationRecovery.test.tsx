import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { SignInUpTwoFactorAuthentication } from '@/auth/sign-in-up/components/internal/SignInUpTwoFactorAuthentication';
import { twoFactorAuthenticationProvisioningUriComponentState } from '@/auth/states/twoFactorAuthenticationProvisioningUriComponentState';
import { loginTokenState } from '@/auth/states/loginTokenState';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode = jest.fn();
const mockEnqueueToast = jest.fn();

jest.mock('@/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    getAuthTokensFromTwoFactorAuthenticationRecoveryCode:
      mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode,
  }),
}));

jest.mock('@/captcha/hooks/useGetCaptchaToken', () => ({
  useGetCaptchaToken: () => ({ getCaptchaToken: async () => 'captcha-token' }),
}));

jest.mock('~/hooks/useNavigateApp', () => ({
  useNavigateApp: () => jest.fn(),
}));

jest.mock('twenty-ui/components/feedback', () => ({
  ...jest.requireActual('twenty-ui/components/feedback'),
  useToast: () => ({ enqueueToast: mockEnqueueToast }),
}));

dynamicActivate(SOURCE_LOCALE);

const buildGraphqlError = (
  subCode: string,
  userFriendlyMessage: string,
): CombinedGraphQLErrors =>
  new CombinedGraphQLErrors({
    errors: [
      {
        message: subCode,
        extensions: { subCode, userFriendlyMessage },
      },
    ],
  });

const renderRecoveryStep = () =>
  render(
    <JotaiProvider store={jotaiStore}>
      <ThemeProvider colorScheme="light">
        <I18nProvider i18n={i18n}>
          <SignInUpTwoFactorAuthentication />
        </I18nProvider>
      </ThemeProvider>
    </JotaiProvider>,
  );

const submitRecoveryCode = async (recoveryCode: string) => {
  const user = userEvent.setup();

  await user.type(
    screen.getByPlaceholderText('XXXXX-XXXXX-XXXXX-XXXXX'),
    recoveryCode,
  );
  await user.click(screen.getByRole('button', { name: 'Continue' }));
};

describe('SignInUpTwoFactorAuthenticationRecovery', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    jotaiStore.set(loginTokenState.atom, 'login-token');
    jotaiStore.set(
      signInUpStepState.atom,
      SignInUpStep.TwoFactorAuthenticationRecovery,
    );
  });

  it('signs in with the recovery code and reminds the member to set up two-factor authentication again', async () => {
    mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode.mockResolvedValue({
      provisioningUri: null,
      isTwoFactorAuthenticationReset: true,
    });

    renderRecoveryStep();
    await submitRecoveryCode('ABCDE-FGHJK-MNPQR-STVWX');

    expect(
      mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode,
    ).toHaveBeenCalledWith(
      'ABCDE-FGHJK-MNPQR-STVWX',
      'login-token',
      'captcha-token',
    );
    expect(mockEnqueueToast).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'info' }),
    );
  });

  it('continues to the setup step with the authenticator issued by the redemption when the workspace enforces two-factor authentication', async () => {
    const provisioningUri =
      'otpauth://totp/Twenty:test@example.com?secret=SECRETKEY&issuer=Twenty';

    mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode.mockResolvedValue({
      provisioningUri,
      isTwoFactorAuthenticationReset: true,
    });

    renderRecoveryStep();
    await submitRecoveryCode('ABCDE-FGHJK-MNPQR-STVWX');

    expect(jotaiStore.get(signInUpStepState.atom)).toBe(
      SignInUpStep.TwoFactorAuthenticationProvision,
    );
    expect(
      jotaiStore.get(
        twoFactorAuthenticationProvisioningUriComponentState.atomFamily({
          instanceId: 'login-token',
        }),
      ),
    ).toBe(provisioningUri);
    expect(jotaiStore.get(loginTokenState.atom)).toBe('login-token');
    expect(mockEnqueueToast).not.toHaveBeenCalled();
  });

  it('signs in with a backup code without asking to set up two-factor authentication again', async () => {
    mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode.mockResolvedValue({
      provisioningUri: null,
      isTwoFactorAuthenticationReset: false,
    });

    renderRecoveryStep();
    await submitRecoveryCode('ABCDE-FGHJK-MNPQR-STVWX');

    expect(
      mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode,
    ).toHaveBeenCalledTimes(1);
    expect(mockEnqueueToast).not.toHaveBeenCalled();
    expect(jotaiStore.get(signInUpStepState.atom)).toBe(
      SignInUpStep.TwoFactorAuthenticationRecovery,
    );
  });

  it('shows the server message when the code is rejected', async () => {
    mockGetAuthTokensFromTwoFactorAuthenticationRecoveryCode.mockRejectedValue(
      buildGraphqlError(
        'INVALID_RECOVERY_CODE',
        'Invalid or expired recovery code.',
      ),
    );

    renderRecoveryStep();
    await submitRecoveryCode('WRONG-CODE0-00000-00000');

    expect(mockEnqueueToast).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'error',
        children: 'Invalid or expired recovery code.',
      }),
    );
    expect(jotaiStore.get(signInUpStepState.atom)).toBe(
      SignInUpStep.TwoFactorAuthenticationRecovery,
    );
  });
});
