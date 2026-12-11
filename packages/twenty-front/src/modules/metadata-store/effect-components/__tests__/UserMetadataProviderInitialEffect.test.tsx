/** @jest-environment-options {"url":"https://acme.twenty.test"} */

import { render } from '@testing-library/react';
import { createStore, Provider as JotaiProvider } from 'jotai';

import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { isMultiWorkspaceEnabledState } from '@/client-config/states/isMultiWorkspaceEnabledState';
import { domainConfigurationState } from '@/domain-manager/states/domainConfigurationState';
import { lastAuthenticatedWorkspaceDomainState } from '@/domain-manager/states/lastAuthenticatedWorkspaceDomainState';
import { UserMetadataProviderInitialEffect } from '@/metadata-store/effect-components/UserMetadataProviderInitialEffect';
import { cookieStorage } from '~/utils/cookie-storage';

const mockUseQuery = jest.fn();

jest.mock('@apollo/client/react', () => ({
  ...jest.requireActual('@apollo/client/react'),
  useQuery: () => mockUseQuery(),
}));

const WORKSPACE = {
  workspaceId: 'acme',
  workspaceUrl: 'https://acme.twenty.test',
};
const OTHER_WORKSPACE = {
  workspaceId: 'other',
  workspaceUrl: 'https://other.twenty.test',
};
const COOKIE_ATTRIBUTES = { domain: '.twenty.test' };
const COOKIE_KEY = lastAuthenticatedWorkspaceDomainState.key;

describe('UserMetadataProviderInitialEffect', () => {
  afterEach(() => {
    cookieStorage.removeItem(COOKIE_KEY, COOKIE_ATTRIBUTES);
    localStorage.clear();
  });

  it.each([
    {
      name: 'backfills a legacy cookie for a member of two workspaces',
      initialCookie: WORKSPACE,
      workspaceIds: ['acme', 'other'],
      expectedCookie: { ...WORKSPACE, hasMultipleWorkspaces: true },
    },
    {
      name: 'clears the multiple-workspace flag after a membership is removed',
      initialCookie: { ...WORKSPACE, hasMultipleWorkspaces: true },
      workspaceIds: ['acme'],
      expectedCookie: { ...WORKSPACE, hasMultipleWorkspaces: false },
    },
    {
      name: 'preserves a workspace selected in another tab while the user is loading',
      initialCookie: WORKSPACE,
      workspaceIds: ['acme', 'other'],
      cookieFromAnotherTab: OTHER_WORKSPACE,
      expectedCookie: OTHER_WORKSPACE,
    },
  ])(
    '$name',
    ({ initialCookie, workspaceIds, cookieFromAnotherTab, expectedCookie }) => {
      const store = createStore();
      store.set(isCookieAuthActiveState.atom, true);
      store.set(isMultiWorkspaceEnabledState.atom, true);
      store.set(domainConfigurationState.atom, {
        frontDomain: 'twenty.test',
        defaultSubdomain: 'app',
        serverUrl: '',
      });
      store.set(lastAuthenticatedWorkspaceDomainState.atom, {
        ...initialCookie,
        cookieAttributes: COOKIE_ATTRIBUTES,
      });

      const bootstrap = () => (
        <JotaiProvider store={store}>
          <UserMetadataProviderInitialEffect />
        </JotaiProvider>
      );

      mockUseQuery.mockReturnValue({ loading: true });
      const { rerender } = render(bootstrap());

      if (cookieFromAnotherTab) {
        cookieStorage.setItem(
          COOKIE_KEY,
          JSON.stringify(cookieFromAnotherTab),
          COOKIE_ATTRIBUTES,
        );
      }

      mockUseQuery.mockReturnValue({
        loading: false,
        data: {
          currentUser: {
            currentWorkspace: {
              id: WORKSPACE.workspaceId,
              workspaceUrls: { subdomainUrl: WORKSPACE.workspaceUrl },
            },
            availableWorkspaces: {
              availableWorkspacesForSignIn: workspaceIds.map((id) => ({ id })),
              availableWorkspacesForSignUp: [],
            },
          },
        },
      });
      rerender(bootstrap());

      expect(JSON.parse(cookieStorage.getItem(COOKIE_KEY) ?? 'null')).toEqual(
        expectedCookie,
      );
    },
  );
});
