import { useAuth } from '@/auth/hooks/useAuth';

import { MockedProvider } from '@apollo/client/testing/react';
import { type ReactNode, act } from 'react';
import { MemoryRouter } from 'react-router-dom';

import {
  email,
  mocks,
  password,
  queries,
  results,
  token,
} from '@/auth/hooks/__mocks__/useAuth';
import { affiliatePartnerNameState } from '@/auth/states/affiliatePartnerNameState';
import { billingCheckoutSessionState } from '@/auth/states/billingCheckoutSessionState';
import { isEmailVerificationRequiredState } from '@/client-config/states/isEmailVerificationRequiredState';
import {
  type CurrentUser,
  currentUserState,
} from '@/auth/states/currentUserState';
import {
  type CurrentWorkspace,
  currentWorkspaceState,
} from '@/auth/states/currentWorkspaceState';
import { hasAuthenticatedOnboardedUserState } from '@/auth/states/hasAuthenticatedOnboardedUserState';
import { returnToPathState } from '@/auth/states/returnToPathState';
import {
  SignInUpStep,
  signInUpStepState,
} from '@/auth/states/signInUpStepState';
import { BILLING_CHECKOUT_SESSION_DEFAULT_VALUE } from '@/settings/billing/constants/BillingCheckoutSessionDefaultValue';
import { renderHook, waitFor } from '@testing-library/react';
import { clear } from 'idb-keyval';
import { getDefaultStore } from 'jotai';
import { AppPath } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { ToastProvider } from 'twenty-ui/components/feedback';
import {
  BillingPlanKey,
  OnboardingStatus,
  SubscriptionInterval,
} from '~/generated-metadata/graphql';

const redirectSpy = jest.fn();

const ORGANIZATION_CHECKOUT_SESSION = {
  plan: BillingPlanKey.ORGANIZATION_V2,
  interval: SubscriptionInterval.Month,
  requirePaymentMethod: true,
};

jest.mock('idb-keyval', () => ({
  createStore: jest.fn(() => ({ store: 'mock' })),
  set: jest.fn(() => Promise.resolve()),
  del: jest.fn(() => Promise.resolve()),
  clear: jest.fn(() => Promise.resolve()),
  entries: jest.fn(() => Promise.resolve([])),
}));

jest.mock('@/ui/utilities/state/jotai/utils/isIndexedDbAvailable', () => ({
  isIndexedDbAvailable: () => true,
}));

jest.mock('@/domain-manager/hooks/useRedirect', () => ({
  useRedirect: jest.fn().mockImplementation(() => ({
    redirect: redirectSpy,
  })),
}));

jest.mock('@/domain-manager/hooks/useOrigin', () => ({
  useOrigin: jest.fn().mockImplementation(() => ({
    origin: 'http://localhost',
  })),
}));

jest.mock('@/auth/sign-in-up/hooks/useSignUpInNewWorkspace', () => ({
  useSignUpInNewWorkspace: jest.fn().mockImplementation(() => ({
    createWorkspace: jest.fn(),
  })),
}));

jest.mock('@/domain-manager/hooks/useRedirectToWorkspaceDomain', () => ({
  useRedirectToWorkspaceDomain: jest.fn().mockImplementation(() => ({
    redirectToWorkspaceDomain: jest.fn(),
  })),
}));

jest.mock('@/domain-manager/hooks/useIsCurrentLocationOnAWorkspace', () => ({
  useIsCurrentLocationOnAWorkspace: jest.fn().mockImplementation(() => ({
    isOnAWorkspace: true,
  })),
}));

jest.mock('@/domain-manager/hooks/useLastAuthenticatedWorkspaceDomain', () => ({
  useLastAuthenticatedWorkspaceDomain: jest.fn().mockImplementation(() => ({
    setLastAuthenticateWorkspaceDomain: jest.fn(),
  })),
}));

const Wrapper = ({ children }: { children: ReactNode }) => (
  <MockedProvider mocks={Object.values(mocks)}>
    <MemoryRouter>
      <ToastProvider>{children}</ToastProvider>
    </MemoryRouter>
  </MockedProvider>
);

const renderHooks = () => {
  const { result } = renderHook(
    () => {
      return useAuth();
    },
    {
      wrapper: Wrapper,
    },
  );
  return { result };
};

// jsdom locks window.location.assign, so spy on the implementation behind it.
const spyOnPageNavigation = () => {
  const [implementationSymbol] = Object.getOwnPropertySymbols(window.location);

  const locationImplementation: Pick<Location, 'assign'> = Reflect.get(
    window.location,
    implementationSymbol,
  );

  return jest
    .spyOn(locationImplementation, 'assign')
    .mockImplementation(() => {});
};

describe('useAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getDefaultStore().set(returnToPathState.atom, '');
    getDefaultStore().set(affiliatePartnerNameState.atom, null);
    getDefaultStore().set(
      billingCheckoutSessionState.atom,
      BILLING_CHECKOUT_SESSION_DEFAULT_VALUE,
    );
    getDefaultStore().set(isEmailVerificationRequiredState.atom, false);
    getDefaultStore().set(signInUpStepState.atom, SignInUpStep.Init);
  });

  it('should return login token object', async () => {
    const { result } = renderHooks();

    await act(async () => {
      expect(
        await result.current.getLoginTokenFromCredentials(email, password),
      ).toStrictEqual(results.getLoginTokenFromCredentials);
    });

    expect(mocks.getLoginTokenFromCredentials.result).toHaveBeenCalled();
  });

  it('should verify user', async () => {
    const { result } = renderHooks();

    await act(async () => {
      await result.current.getAuthTokensFromLoginToken(token);
    });

    expect(mocks.getAuthTokensFromLoginToken.result).toHaveBeenCalled();
    expect(mocks.getCurrentUser.result).toHaveBeenCalled();
  });

  it.each([
    [OnboardingStatus.COMPLETED, true],
    [OnboardingStatus.PROFILE_CREATION, false],
  ])(
    'should report whether the user authenticated with onboarding status %s is onboarded',
    async (onboardingStatus, isOnboarded) => {
      const { result } = renderHook(() => useAuth(), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <MockedProvider
            mocks={[
              mocks.getAuthTokensFromLoginToken,
              {
                request: mocks.getCurrentUser.request,
                result: {
                  data: {
                    currentUser: {
                      __typename: 'User',
                      id: 'user-id',
                      onboardingStatus,
                    },
                  },
                },
              },
            ]}
          >
            <MemoryRouter>
              <ToastProvider>{children}</ToastProvider>
            </MemoryRouter>
          </MockedProvider>
        ),
      });

      await act(async () => {
        await result.current.getAuthTokensFromLoginToken(token);
      });

      expect(
        getDefaultStore().get(hasAuthenticatedOnboardedUserState.atom),
      ).toBe(isOnboarded);
    },
  );

  it('should handle credential sign-in', async () => {
    const { result } = renderHooks();

    await act(async () => {
      await result.current.signInWithCredentialsInWorkspace(email, password);
    });

    expect(mocks.getLoginTokenFromCredentials.result).toHaveBeenCalled();
    expect(mocks.getAuthTokensFromLoginToken.result).toHaveBeenCalled();
  });

  it('should handle google sign-in', async () => {
    const { result } = renderHooks();

    await act(async () => {
      await result.current.signInWithGoogle({
        workspaceInviteHash: 'workspaceInviteHash',
        action: 'join-workspace',
      });
    });

    expect(redirectSpy).toHaveBeenCalledWith(
      expect.stringContaining(
        '/auth/google?workspaceInviteHash=workspaceInviteHash',
      ),
    );
  });

  it('should forward returnToPath to /auth/google when set in state', async () => {
    getDefaultStore().set(
      returnToPathState.atom,
      '/authorize?response_type=code&client_id=abc&state=xyz',
    );

    const { result } = renderHooks();

    await act(async () => {
      await result.current.signInWithGoogle({
        action: 'list-available-workspaces',
      });
    });

    const calledWithUrl = redirectSpy.mock.calls[0]?.[0] as string;
    const parsed = new URL(calledWithUrl);

    expect(parsed.pathname).toBe('/auth/google');
    expect(parsed.searchParams.get('action')).toBe('list-available-workspaces');
    expect(parsed.searchParams.get('returnToPath')).toBe(
      '/authorize?response_type=code&client_id=abc&state=xyz',
    );
  });

  it('should not forward an invalid (protocol-relative) returnToPath', async () => {
    getDefaultStore().set(returnToPathState.atom, '//evil.example.com');

    const { result } = renderHooks();

    await act(async () => {
      await result.current.signInWithGoogle({
        action: 'list-available-workspaces',
      });
    });

    const calledWithUrl = redirectSpy.mock.calls[0]?.[0] as string;
    const parsed = new URL(calledWithUrl);

    expect(parsed.searchParams.has('returnToPath')).toBe(false);
  });

  it('should forward the plan picked before signing in to /auth/google', async () => {
    getDefaultStore().set(
      billingCheckoutSessionState.atom,
      ORGANIZATION_CHECKOUT_SESSION,
    );

    const { result } = renderHooks();

    await act(async () => {
      await result.current.signInWithGoogle({
        action: 'create-new-workspace',
      });
    });

    const [redirectUrl] = redirectSpy.mock.calls[0];

    expect(
      new URL(redirectUrl).searchParams.get('billingCheckoutSessionState'),
    ).toBe(JSON.stringify(ORGANIZATION_CHECKOUT_SESSION));
  });

  it('should handle sign-out', async () => {
    sessionStorage.setItem('lingering-key', 'should-be-cleared');
    localStorage.setItem('metadataStoreState__views', 'should-be-cleared');
    getDefaultStore().set(currentWorkspaceState.atom, {
      id: 'workspace-id',
      activationStatus: WorkspaceActivationStatus.SUSPENDED,
    } as CurrentWorkspace);
    getDefaultStore().set(currentUserState.atom, {
      id: 'user-id',
    } as CurrentUser);

    getDefaultStore().set(hasAuthenticatedOnboardedUserState.atom, true);

    const { result } = renderHooks();

    await act(async () => {
      result.current.signOut();
    });

    expect(sessionStorage.length).toBe(0);
    expect(localStorage.getItem('metadataStoreState__views')).toBeNull();
    expect(getDefaultStore().get(currentWorkspaceState.atom)).toBeNull();
    expect(getDefaultStore().get(currentUserState.atom)).toBeNull();
    expect(getDefaultStore().get(hasAuthenticatedOnboardedUserState.atom)).toBe(
      false,
    );
  });

  it('should leave the page on sign-out only once the cached metadata is cleared', async () => {
    const pageNavigationSpy = spyOnPageNavigation();
    let finishClearing = () => {};
    jest.mocked(clear).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishClearing = resolve;
        }),
    );

    const { result } = renderHooks();

    act(() => {
      void result.current.signOut();
    });

    await waitFor(() => expect(clear).toHaveBeenCalled());
    expect(pageNavigationSpy).not.toHaveBeenCalled();

    finishClearing();

    await waitFor(() =>
      expect(pageNavigationSpy).toHaveBeenCalledWith(AppPath.SignInUp),
    );
  });

  it('should still leave the page on sign-out when clearing the cached metadata fails', async () => {
    const pageNavigationSpy = spyOnPageNavigation();
    jest.mocked(clear).mockRejectedValueOnce(new Error('IndexedDB failure'));

    const { result } = renderHooks();

    await act(async () => {
      await result.current.signOut();
    });

    expect(clear).toHaveBeenCalled();
    expect(pageNavigationSpy).toHaveBeenCalledWith(AppPath.SignInUp);
  });

  it('should handle credential sign-up', async () => {
    const { result } = renderHooks();

    await act(async () => {
      await result.current.signUpWithCredentialsInWorkspace({
        email,
        password,
      });
    });

    expect(mocks.signUpInWorkspace.result).toHaveBeenCalled();
  });

  it('should ask for email verification after a workspace sign-up with an unverified email', async () => {
    getDefaultStore().set(isEmailVerificationRequiredState.atom, true);

    const { result } = renderHooks();

    await act(async () => {
      await result.current.signUpWithCredentialsInWorkspace({
        email,
        password,
      });
    });

    expect(getDefaultStore().get(signInUpStepState.atom)).toBe(
      SignInUpStep.EmailVerification,
    );
    expect(mocks.getAuthTokensFromLoginToken.result).not.toHaveBeenCalled();
  });

  it('should log in after a workspace sign-up whose invitation verified the email', async () => {
    getDefaultStore().set(isEmailVerificationRequiredState.atom, true);

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MockedProvider
          mocks={[
            {
              request: mocks.signUpInWorkspace.request,
              result: {
                data: {
                  signUpInWorkspace: {
                    ...results.signUpInWorkspace,
                    isEmailVerified: true,
                  },
                },
              },
            },
            mocks.getAuthTokensFromLoginToken,
            mocks.getCurrentUser,
          ]}
        >
          <MemoryRouter>
            <ToastProvider>{children}</ToastProvider>
          </MemoryRouter>
        </MockedProvider>
      ),
    });

    await act(async () => {
      await result.current.signUpWithCredentialsInWorkspace({
        email,
        password,
      });
    });

    expect(getDefaultStore().get(signInUpStepState.atom)).toBe(
      SignInUpStep.Init,
    );
    expect(mocks.getAuthTokensFromLoginToken.result).toHaveBeenCalled();
  });

  const expectCredentialSignUpToSend = async (
    expectedVariables: Record<string, unknown>,
  ) => {
    getDefaultStore().set(isEmailVerificationRequiredState.atom, true);

    const signUpResult = jest.fn(() => ({
      data: {
        signUp: {
          __typename: 'AvailableWorkspacesAndAccessTokens',
          availableWorkspaces: {
            __typename: 'AvailableWorkspaces',
            availableWorkspacesForSignIn: [],
            availableWorkspacesForSignUp: [],
          },
        },
      },
    }));

    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <MockedProvider
          mocks={[
            {
              request: { query: queries.signup, variables: () => true },
              result: signUpResult,
            },
          ]}
        >
          <MemoryRouter>
            <ToastProvider>{children}</ToastProvider>
          </MemoryRouter>
        </MockedProvider>
      ),
    });

    await act(async () => {
      await result.current.signUpWithCredentials(email, password);
    });

    expect(signUpResult).toHaveBeenCalledTimes(1);
    expect(signUpResult).toHaveBeenCalledWith(
      expect.objectContaining(expectedVariables),
    );
  };

  it('should send the stored partner with a credential sign-up', async () => {
    getDefaultStore().set(affiliatePartnerNameState.atom, {
      partner: 'northwind',
    });

    await expectCredentialSignUpToSend({
      email,
      affiliatePartnerName: 'northwind',
    });
  });

  it('should send the plan picked before a credential sign-up', async () => {
    getDefaultStore().set(
      billingCheckoutSessionState.atom,
      ORGANIZATION_CHECKOUT_SESSION,
    );

    await expectCredentialSignUpToSend({
      email,
      verifyEmailRedirectPath: expect.stringContaining(
        `billingCheckoutSession=${encodeURIComponent(JSON.stringify(ORGANIZATION_CHECKOUT_SESSION))}`,
      ),
    });
  });
});
