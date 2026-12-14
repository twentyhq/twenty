import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { SignInUpWorkspaceScopeForm } from '@/auth/sign-in-up/components/SignInUpWorkspaceScopeForm';
import { SignInUpStep } from '@/auth/states/signInUpStepState';
import { SignInUpMode } from '@/auth/types/SignInUpMode';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { workspaceAuthProvidersState } from '@/workspace/states/workspaceAuthProvidersState';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const useSignInUpMock = jest.fn();

jest.mock('@/auth/sign-in-up/hooks/useSignInUp', () => ({
  useSignInUp: () => useSignInUpMock(),
}));

jest.mock('@/auth/sign-in-up/hooks/useSignInUpForm', () => ({
  useSignInUpForm: () => ({
    form: {
      getValues: () => 'person@example.com',
    },
  }),
}));

jest.mock('@/auth/sign-in-up/hooks/useHandleResetPassword', () => ({
  useHandleResetPassword: () => ({
    handleResetPassword: () => jest.fn(),
  }),
}));

jest.mock('@/auth/sign-in-up/hooks/useWorkspaceBypass', () => ({
  useWorkspaceBypass: () => ({
    shouldOfferBypass: false,
    shouldUseBypass: false,
  }),
}));

jest.mock(
  '@/auth/sign-in-up/components/internal/SignInUpWithCredentials',
  () => ({
    SignInUpWithCredentials: () => <div>credentials-form</div>,
  }),
);

dynamicActivate(SOURCE_LOCALE);

const renderSignInUpWorkspaceScopeForm = () =>
  render(
    <JotaiProvider store={jotaiStore}>
      <ThemeProvider colorScheme="light">
        <I18nProvider i18n={i18n}>
          <SignInUpWorkspaceScopeForm />
        </I18nProvider>
      </ThemeProvider>
    </JotaiProvider>,
  );

describe('SignInUpWorkspaceScopeForm', () => {
  beforeEach(() => {
    resetJotaiStore();
    jotaiStore.set(workspaceAuthProvidersState.atom, {
      google: false,
      magicLink: false,
      microsoft: false,
      password: true,
      sso: [],
    });
  });

  it('shows the forgot-password link while signing in', () => {
    useSignInUpMock.mockReturnValue({
      signInUpStep: SignInUpStep.Password,
      signInUpMode: SignInUpMode.SignIn,
    });

    renderSignInUpWorkspaceScopeForm();

    expect(screen.getByText('Forgot your password?')).toBeInTheDocument();
  });

  it('hides the forgot-password link while signing up', () => {
    useSignInUpMock.mockReturnValue({
      signInUpStep: SignInUpStep.Password,
      signInUpMode: SignInUpMode.SignUp,
    });

    renderSignInUpWorkspaceScopeForm();

    expect(screen.queryByText('Forgot your password?')).not.toBeInTheDocument();
  });
});
