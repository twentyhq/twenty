import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { hasAuthenticatedOnboardedUserState } from '@/auth/states/hasAuthenticatedOnboardedUserState';
import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { isCurrentUserLoadedState } from '@/auth/states/isCurrentUserLoadedState';
import { MinimalMetadataLoadEffect } from '@/metadata-store/effect-components/MinimalMetadataLoadEffect';
import { metadataLoadedVersionState } from '@/metadata-store/states/metadataLoadedVersionState';
import { act, renderHook } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { type ReactNode } from 'react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { WorkspaceActivationStatus } from 'twenty-shared/workspace';
import { OnboardingStatus } from '~/generated-metadata/graphql';
import {
  mockCurrentWorkspace,
  mockedUserData,
} from '~/testing/mock-data/users';

const mockLoadMinimalMetadata = jest.fn();

jest.mock('@/metadata-store/hooks/useLoadMinimalMetadata', () => ({
  useLoadMinimalMetadata: () => ({
    loadMinimalMetadata: mockLoadMinimalMetadata,
  }),
}));

jest.mock('@/metadata-store/hooks/useLoadStaleMetadataEntities', () => ({
  useLoadStaleMetadataEntities: () => ({
    loadStaleMetadataEntities: jest.fn(),
  }),
}));

const renderEffect = ({
  path,
  isLogged = true,
  onboardingStatus = OnboardingStatus.COMPLETED,
  activationStatus = WorkspaceActivationStatus.ACTIVE,
}: {
  path: string;
  isLogged?: boolean;
  onboardingStatus?: OnboardingStatus;
  activationStatus?: WorkspaceActivationStatus;
}) => {
  const store = createStore();

  store.set(isCookieAuthActiveState.atom, isLogged);
  store.set(isCurrentUserLoadedState.atom, true);
  store.set(
    currentUserState.atom,
    isLogged ? { ...mockedUserData, onboardingStatus } : null,
  );
  store.set(
    currentWorkspaceState.atom,
    isLogged ? { ...mockCurrentWorkspace, activationStatus } : null,
  );

  const { result } = renderHook(() => useNavigate(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <JotaiProvider store={store}>
        <MemoryRouter initialEntries={[path]}>
          <MinimalMetadataLoadEffect />
          {children}
        </MemoryRouter>
      </JotaiProvider>
    ),
  });

  return {
    store,
    navigateTo: (nextPath: string) => act(async () => result.current(nextPath)),
  };
};

describe('MinimalMetadataLoadEffect', () => {
  beforeEach(() => {
    localStorage.clear();
    mockLoadMinimalMetadata.mockReset().mockResolvedValue(null);
  });

  it.each([
    WorkspaceActivationStatus.CREATED,
    WorkspaceActivationStatus.ACTIVE,
    WorkspaceActivationStatus.SUSPENDED,
  ])(
    'should load metadata once in the app of a %s workspace',
    async (activationStatus) => {
      const { navigateTo } = renderEffect({
        path: '/objects/companies',
        activationStatus,
      });

      await navigateTo('/objects/people');

      expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    WorkspaceActivationStatus.PENDING_CREATION,
    WorkspaceActivationStatus.ONGOING_CREATION,
  ])(
    'should not load metadata of a workspace that is %s',
    async (activationStatus) => {
      renderEffect({ path: '/objects/companies', activationStatus });

      expect(mockLoadMinimalMetadata).not.toHaveBeenCalled();
    },
  );

  it('should not load metadata when signed out', () => {
    renderEffect({ path: '/objects/companies', isLogged: false });

    expect(mockLoadMinimalMetadata).not.toHaveBeenCalled();
  });

  it('should reload metadata when it is invalidated', async () => {
    const { store } = renderEffect({ path: '/objects/companies' });

    await act(async () => store.set(metadataLoadedVersionState.atom, 1));

    expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(2);
  });

  it.each([
    [AppPath.WorkspaceActivation, OnboardingStatus.WORKSPACE_ACTIVATION],
    [AppPath.CreateProfile, OnboardingStatus.PROFILE_CREATION],
    [AppPath.SyncEmails, OnboardingStatus.SYNC_EMAIL],
    [AppPath.InviteTeam, OnboardingStatus.INVITE_TEAM],
    [AppPath.InviteTeam, OnboardingStatus.COMPLETED],
    [AppPath.PlanRequired, OnboardingStatus.PLAN_REQUIRED],
    [AppPath.PlanRequired, OnboardingStatus.COMPLETED],
    [AppPath.ResetPassword, OnboardingStatus.COMPLETED],
  ])(
    'should wait for the user to leave %s with status %s',
    async (path, onboardingStatus) => {
      const { navigateTo } = renderEffect({ path, onboardingStatus });

      expect(mockLoadMinimalMetadata).not.toHaveBeenCalled();

      await navigateTo('/objects/companies');

      expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(1);
    },
  );

  it('should not load metadata with the session that was active before the login token is exchanged', async () => {
    renderEffect({ path: '/verify?loginToken=token' });

    expect(mockLoadMinimalMetadata).not.toHaveBeenCalled();
  });

  it.each([AppPath.Verify, AppPath.SignInUp])(
    'should load metadata once on %s as soon as an onboarded user is authenticated',
    async (path) => {
      const { store, navigateTo } = renderEffect({ path });

      await act(async () =>
        store.set(hasAuthenticatedOnboardedUserState.atom, true),
      );

      expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(1);

      await navigateTo('/objects/companies');

      expect(mockLoadMinimalMetadata).toHaveBeenCalledTimes(1);
    },
  );
});
