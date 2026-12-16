import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ThemeProvider } from 'twenty-ui/theme';

import { SignInUpGlobalScopeForm } from '@/auth/sign-in-up/components/SignInUpGlobalScopeForm';
import { signInUpModeState } from '@/auth/states/signInUpModeState';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { SignInUpMode } from '@/auth/types/SignInUpMode';
import { authProvidersState } from '@/client-config/states/authProvidersState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const buildWorkspaceUrlMock = jest.fn();
const signOutMock = jest.fn();
const createWorkspaceMock = jest.fn();
const handleResetPasswordMock = jest.fn();
const resetPasswordClickMock = jest.fn();

jest.mock('@/auth/hooks/useAuth', () => ({
  useAuth: () => ({
    signOut: signOutMock,
  }),
}));

jest.mock('@/domain-manager/hooks/useBuildWorkspaceUrl', () => ({
  useBuildWorkspaceUrl: () => ({
    buildWorkspaceUrl: buildWorkspaceUrlMock,
  }),
}));

jest.mock('@/auth/sign-in-up/hooks/useSignUpInNewWorkspace', () => ({
  useSignUpInNewWorkspace: () => ({
    createWorkspace: createWorkspaceMock,
  }),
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
    handleResetPassword: handleResetPasswordMock,
  }),
}));

jest.mock(
  '@/auth/sign-in-up/components/internal/SignInUpWithCredentials',
  () => ({
    SignInUpWithCredentials: () => <div>credentials-form</div>,
  }),
);

jest.mock('@/auth/sign-in-up/components/internal/SignInUpWithGoogle', () => ({
  SignInUpWithGoogle: ({ action }: { action: string }) => (
    <div>google-sign-in-{action}</div>
  ),
}));

jest.mock(
  '@/auth/sign-in-up/components/internal/SignInUpWithMicrosoft',
  () => ({
    SignInUpWithMicrosoft: () => null,
  }),
);

dynamicActivate(SOURCE_LOCALE);

const renderSignInUpGlobalScopeForm = () =>
  render(
    <MockedProvider mocks={[]}>
      <JotaiProvider store={jotaiStore}>
        <ThemeProvider colorScheme="light">
          <I18nProvider i18n={i18n}>
            <SignInUpGlobalScopeForm />
          </I18nProvider>
        </ThemeProvider>
      </JotaiProvider>
    </MockedProvider>,
  );

describe('SignInUpGlobalScopeForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetJotaiStore();
    handleResetPasswordMock.mockReturnValue(resetPasswordClickMock);
    window.history.replaceState({}, '', '/welcome');
  });

  it('lists available workspaces after Google sign-in by default', () => {
    jotaiStore.set(authProvidersState.atom, {
      google: true,
      magicLink: false,
      microsoft: false,
      password: false,
      sso: [],
    });

    renderSignInUpGlobalScopeForm();

    expect(
      screen.getByText('google-sign-in-list-available-workspaces'),
    ).toBeInTheDocument();
  });

  it('keeps the create-new-workspace intent through Google sign-in', () => {
    window.history.replaceState({}, '', '/welcome?action=create-new-workspace');
    jotaiStore.set(authProvidersState.atom, {
      google: true,
      magicLink: false,
      microsoft: false,
      password: false,
      sso: [],
    });

    renderSignInUpGlobalScopeForm();

    expect(
      screen.getByText('google-sign-in-create-new-workspace'),
    ).toBeInTheDocument();
  });

  it('renders forgot-password link on password step and triggers reset callback', () => {
    jotaiStore.set(signInUpStepState.atom, SignInUpStep.Password);
    jotaiStore.set(signInUpModeState.atom, SignInUpMode.SignIn);
    jotaiStore.set(authProvidersState.atom, {
      google: false,
      magicLink: false,
      microsoft: false,
      password: true,
      sso: [],
    });

    renderSignInUpGlobalScopeForm();

    const forgotPasswordLink = screen.getByText('Forgot your password?');

    expect(forgotPasswordLink).toBeInTheDocument();
    expect(handleResetPasswordMock).toHaveBeenCalledWith('person@example.com');

    fireEvent.click(forgotPasswordLink);

    expect(resetPasswordClickMock).toHaveBeenCalledTimes(1);
  });

  it('hides the forgot-password link while signing up', () => {
    jotaiStore.set(signInUpStepState.atom, SignInUpStep.Password);
    jotaiStore.set(signInUpModeState.atom, SignInUpMode.SignUp);
    jotaiStore.set(authProvidersState.atom, {
      google: false,
      magicLink: false,
      microsoft: false,
      password: true,
      sso: [],
    });

    renderSignInUpGlobalScopeForm();

    expect(screen.queryByText('Forgot your password?')).not.toBeInTheDocument();
  });
});
