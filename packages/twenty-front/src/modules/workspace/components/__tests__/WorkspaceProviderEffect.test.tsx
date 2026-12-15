import { render, waitFor } from '@testing-library/react';
import { Provider as JotaiProvider } from 'jotai';

import { isCookieAuthActiveState } from '@/auth/states/isCookieAuthActiveState';
import { isMultiWorkspaceEnabledState } from '@/client-config/states/isMultiWorkspaceEnabledState';
import { domainConfigurationState } from '@/domain-manager/states/domainConfigurationState';
import { lastAuthenticatedWorkspaceDomainState } from '@/domain-manager/states/lastAuthenticatedWorkspaceDomainState';
import {
  jotaiStore,
  resetJotaiStore,
} from '@/ui/utilities/state/jotai/jotaiStore';
import { WorkspaceProviderEffect } from '@/workspace/components/WorkspaceProviderEffect';

jest.mock('@/domain-manager/hooks/useGetPublicWorkspaceDataByDomain', () => ({
  useGetPublicWorkspaceDataByDomain: () => ({ data: undefined }),
}));

let mockIsDefaultDomain = false;

jest.mock('@/domain-manager/hooks/useIsCurrentLocationOnDefaultDomain', () => ({
  useIsCurrentLocationOnDefaultDomain: () => ({
    isDefaultDomain: mockIsDefaultDomain,
  }),
}));

jest.mock('@/app/hooks/useInitializeQueryParamState', () => ({
  useInitializeQueryParamState: () => ({
    initializeQueryParamState: jest.fn(),
  }),
}));

const renderEffect = () =>
  render(
    <JotaiProvider store={jotaiStore}>
      <WorkspaceProviderEffect />
    </JotaiProvider>,
  );

describe('WorkspaceProviderEffect', () => {
  let windowOpenSpy: jest.SpyInstance;

  beforeEach(() => {
    resetJotaiStore();
    mockIsDefaultDomain = false;
    windowOpenSpy = jest.spyOn(window, 'open').mockReturnValue(null);
    window.history.pushState({}, '', '/objects/companies?view=all');
    jotaiStore.set(domainConfigurationState.atom, {
      frontDomain: 'localhost',
      defaultSubdomain: 'app',
      publicFunctionDomain: undefined,
      serverUrl: '',
    });
  });

  afterEach(() => {
    windowOpenSpy.mockRestore();
  });

  it('redirects the bare front domain to the default domain once, keeping path and query', async () => {
    jotaiStore.set(isMultiWorkspaceEnabledState.atom, true);

    const { rerender } = renderEffect();
    rerender(
      <JotaiProvider store={jotaiStore}>
        <WorkspaceProviderEffect />
      </JotaiProvider>,
    );

    await waitFor(() => expect(windowOpenSpy).toHaveBeenCalled());

    expect(windowOpenSpy).toHaveBeenCalledTimes(1);
    expect(windowOpenSpy).toHaveBeenCalledWith(
      'http://app.localhost/objects/companies?view=all',
      '_self',
    );
  });

  it('does not redirect the front domain in single-workspace mode', async () => {
    jotaiStore.set(isMultiWorkspaceEnabledState.atom, false);

    renderEffect();

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(windowOpenSpy).not.toHaveBeenCalled();
  });

  describe('on the default domain with a last authenticated workspace', () => {
    beforeEach(() => {
      mockIsDefaultDomain = true;
      jotaiStore.set(isMultiWorkspaceEnabledState.atom, true);
      jotaiStore.set(domainConfigurationState.atom, {
        frontDomain: 'twenty.test',
        defaultSubdomain: 'app',
        publicFunctionDomain: undefined,
        serverUrl: '',
      });
      jotaiStore.set(lastAuthenticatedWorkspaceDomainState.atom, {
        workspaceUrl: 'http://acme.localhost',
        workspaceId: 'acme-workspace-id',
      });
      window.history.pushState({}, '', '/welcome');
    });

    it('redirects a logged-out visitor of the sign-in page to the last workspace', async () => {
      renderEffect();

      await waitFor(() =>
        expect(windowOpenSpy).toHaveBeenCalledWith(
          expect.stringContaining('http://acme.localhost/welcome'),
          '_self',
        ),
      );
      expect(windowOpenSpy).toHaveBeenCalledTimes(1);
    });

    const setLastWorkspace = (hasMultipleWorkspaces: boolean) =>
      jotaiStore.set(lastAuthenticatedWorkspaceDomainState.atom, {
        workspaceUrl: 'http://acme.localhost',
        workspaceId: 'acme-workspace-id',
        hasMultipleWorkspaces,
      });

    it('lets a logged user with several workspaces choose one on the sign-in page', async () => {
      jotaiStore.set(isCookieAuthActiveState.atom, true);
      setLastWorkspace(true);

      renderEffect();

      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(windowOpenSpy).not.toHaveBeenCalled();
    });

    it('redirects a logged user with a single workspace from the sign-in page', async () => {
      jotaiStore.set(isCookieAuthActiveState.atom, true);
      setLastWorkspace(false);

      renderEffect();

      await waitFor(() =>
        expect(windowOpenSpy).toHaveBeenCalledWith(
          expect.stringContaining('http://acme.localhost/welcome'),
          '_self',
        ),
      );
      expect(windowOpenSpy).toHaveBeenCalledTimes(1);
    });

    it('still redirects a logged user with several workspaces outside the sign-in page', async () => {
      jotaiStore.set(isCookieAuthActiveState.atom, true);
      setLastWorkspace(true);
      window.history.pushState({}, '', '/objects/companies');

      renderEffect();

      await waitFor(() =>
        expect(windowOpenSpy).toHaveBeenCalledWith(
          expect.stringContaining('http://acme.localhost/objects/companies'),
          '_self',
        ),
      );
      expect(windowOpenSpy).toHaveBeenCalledTimes(1);
    });
  });
});
