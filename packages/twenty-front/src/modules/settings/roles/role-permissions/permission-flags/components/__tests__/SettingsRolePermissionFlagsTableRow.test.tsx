import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { SettingsRolePermissionFlagsTableRow } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRolePermissionFlagsTableRow';
import { toSettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/utils/toSettingsRolePermissionsSettingPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { type RoleManifest } from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { IconLock } from 'twenty-ui/icon';
import { mockedPermissionFlags } from '~/testing/mock-data/permission-flags';
import { mockCurrentWorkspace } from '~/testing/mock-data/users';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const ROLE_ID = 'role-id';
const { API_KEYS_AND_WEBHOOKS, WORKSPACE } =
  TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER;

const renderSettingsPagesRow = ({
  role,
  applicationGrantConstraints,
}: {
  role: Partial<RoleManifest>;
  applicationGrantConstraints?: ApplicationGrantConstraints;
}) => {
  const store = createStore();

  store.set(currentWorkspaceState.atom, mockCurrentWorkspace);
  store.set(settingsDraftRoleFamilyState.atomFamily(ROLE_ID), (draftRole) => ({
    ...draftRole,
    ...role,
  }));

  render(
    <I18nProvider i18n={i18n}>
      <Provider store={store}>
        <SettingsRolePermissionFlagsTableRow
          roleId={ROLE_ID}
          permissionType="settings"
          permissionFlags={mockedPermissionFlags.map((permissionFlag) =>
            toSettingsRolePermissionsSettingPermission({
              permissionFlag,
              getIcon: () => IconLock,
            }),
          )}
          isEditable
          applicationGrantConstraints={applicationGrantConstraints}
        />
      </Provider>
    </I18nProvider>,
  );
};

const getSelectedOptionCount = () =>
  screen.queryAllByRole('option', { selected: true }).length;

describe('SettingsRolePermissionFlagsTableRow', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));

  it('should turn a single settings page on and off', async () => {
    const user = userEvent.setup();

    renderSettingsPagesRow({
      role: { permissionFlagUniversalIdentifiers: [API_KEYS_AND_WEBHOOKS] },
    });

    await user.click(screen.getByText(/^1 of \d+$/));
    await user.click(screen.getByRole('option', { name: 'Workspace' }));

    expect(screen.getByText(/^2 of \d+$/)).toBeInTheDocument();

    await user.click(screen.getByRole('option', { name: 'Workspace' }));

    expect(screen.getByText(/^1 of \d+$/)).toBeInTheDocument();
  });

  it('should include every page in all settings pages, and go back to the chosen ones', async () => {
    const user = userEvent.setup();

    renderSettingsPagesRow({
      role: { permissionFlagUniversalIdentifiers: [API_KEYS_AND_WEBHOOKS] },
    });

    await user.click(screen.getByText(/^1 of \d+$/));
    await user.click(
      screen.getByRole('option', { name: /^All settings pages/ }),
    );

    expect(screen.getByText('All, including later ones')).toBeInTheDocument();
    expect(getSelectedOptionCount()).toBe(screen.getAllByRole('option').length);
    expect(screen.getByRole('option', { name: /^Workspace/ })).toBeDisabled();

    await user.click(
      screen.getByRole('option', { name: /^All settings pages/ }),
    );

    expect(screen.getByText(/^1 of \d+$/)).toBeInTheDocument();
    expect(getSelectedOptionCount()).toBe(1);
  });

  it('should lock the pages an app requested', async () => {
    const user = userEvent.setup();

    renderSettingsPagesRow({
      role: {
        permissionFlagUniversalIdentifiers: [API_KEYS_AND_WEBHOOKS, WORKSPACE],
      },
      applicationGrantConstraints: {
        applicationName: 'Lead enricher',
        requestedRole: {
          permissionFlagUniversalIdentifiers: [API_KEYS_AND_WEBHOOKS],
        },
        grantedRole: {
          permissionFlagUniversalIdentifiers: [
            API_KEYS_AND_WEBHOOKS,
            WORKSPACE,
          ],
        },
      },
    });

    await user.click(screen.getByText(/^2 of \d+$/));

    expect(screen.getAllByText('Requested by Lead enricher')).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'Workspace' })).toBeEnabled();

    await user.click(screen.getByRole('option', { name: 'Workspace' }));

    expect(screen.getByText(/^1 of \d+$/)).toBeInTheDocument();
  });

  it('should offer no all settings pages access for a role made for agents', async () => {
    const user = userEvent.setup();

    renderSettingsPagesRow({
      role: {
        canBeAssignedToAgents: true,
        canBeAssignedToUsers: false,
        permissionFlagUniversalIdentifiers: [],
      },
    });

    await user.click(screen.getByText('None'));

    expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
    expect(
      screen.queryByRole('option', { name: /^All settings pages/ }),
    ).not.toBeInTheDocument();
  });
});
