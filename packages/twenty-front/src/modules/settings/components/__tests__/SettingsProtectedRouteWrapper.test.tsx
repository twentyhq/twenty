import { render, screen, waitFor } from '@testing-library/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { createStore, Provider as JotaiProvider } from 'jotai';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';

import { currentUserWorkspaceState } from '@/auth/states/currentUserWorkspaceState';
import { SettingsProtectedRouteWrapper } from '@/settings/components/SettingsProtectedRouteWrapper';
import { WorkspaceSurfaceContext } from '@/ui/layout/contexts/WorkspaceSurfaceContext';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { messages } from '~/locales/generated/en';

i18n.load({
  [SOURCE_LOCALE]: messages,
});
i18n.activate(SOURCE_LOCALE);

const useIsLoggedMock = jest.fn(() => true);
const useIsFeatureEnabledMock = jest.fn(() => true);

jest.mock('@/auth/hooks/useIsLogged', () => ({
  useIsLogged: () => useIsLoggedMock(),
}));

jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => useIsFeatureEnabledMock(),
}));

const CurrentPathname = () => {
  const location = useLocation();

  return <span data-testid="pathname">{location.pathname}</span>;
};

const renderProtectedRoute = ({
  surface,
  settingsPermission = PermissionFlagType.ROLES,
  permissionFlags = [],
}: {
  surface: 'main' | 'side-panel';
  settingsPermission?: PermissionFlagType | PermissionFlagType[];
  permissionFlags?: PermissionFlagType[];
}) => {
  const store = createStore();

  store.set(currentUserWorkspaceState.atom, {
    permissionFlags,
    twoFactorAuthenticationMethodSummary: [],
    isImpersonating: false,
    objectRecordsPermissions: [],
  });

  return render(
    <JotaiProvider store={store}>
      <WorkspaceSurfaceContext.Provider
        value={{
          type: surface,
          instanceId: surface === 'main' ? 'main' : 'panel-page-1',
          ownsRouteLocation: true,
        }}
      >
        <I18nProvider i18n={i18n}>
          <MemoryRouter initialEntries={['/settings/roles']}>
            <CurrentPathname />
            <Routes>
              <Route
                element={
                  <SettingsProtectedRouteWrapper
                    settingsPermission={settingsPermission}
                  />
                }
              >
                <Route
                  path="/settings/roles"
                  element={<span>Protected settings</span>}
                />
              </Route>
              <Route path="/settings/profile" element={<span>Profile</span>} />
            </Routes>
          </MemoryRouter>
        </I18nProvider>
      </WorkspaceSurfaceContext.Provider>
    </JotaiProvider>,
  );
};

describe('SettingsProtectedRouteWrapper', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useIsLoggedMock.mockReturnValue(true);
    useIsFeatureEnabledMock.mockReturnValue(true);
  });

  it('keeps a denied side-panel route in place', () => {
    renderProtectedRoute({ surface: 'side-panel' });

    expect(screen.getByTestId('pathname')).toHaveTextContent('/settings/roles');
    expect(
      screen.getByText("You don't have access to this settings page."),
    ).toBeInTheDocument();
    expect(screen.queryByText('Profile')).not.toBeInTheDocument();
  });

  it('opens a route that accepts several permissions with only one of them', () => {
    renderProtectedRoute({
      surface: 'main',
      settingsPermission: [
        PermissionFlagType.NAVIGATION_UPDATE,
        PermissionFlagType.RECORD_LAYOUT_UPDATE,
      ],
      permissionFlags: [PermissionFlagType.RECORD_LAYOUT_UPDATE],
    });

    expect(screen.getByText('Protected settings')).toBeInTheDocument();
  });

  it('preserves the existing profile redirect on the main surface', async () => {
    renderProtectedRoute({ surface: 'main' });

    await waitFor(() =>
      expect(screen.getByTestId('pathname')).toHaveTextContent(
        '/settings/profile',
      ),
    );
    expect(screen.getByText('Profile')).toBeInTheDocument();
  });
});
