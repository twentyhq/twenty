import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { SettingsRoleItemActionsTableRow } from '@/settings/roles/role-permissions/permission-flags/components/SettingsRoleItemActionsTableRow';
import { SETTINGS_ROLE_ITEM_TYPES } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';
import { toSettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/utils/toSettingsRolePermissionsSettingPermission';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createStore, Provider } from 'jotai';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { IconLock } from 'twenty-ui/icon';
import { mockedPermissionFlags } from '~/testing/mock-data/permission-flags';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const ROLE_ID = 'role-id';

const renderRows = (
  permissionFlagUniversalIdentifiers: string[],
  applicationGrantConstraints?: ApplicationGrantConstraints,
) => {
  const store = createStore();

  store.set(settingsDraftRoleFamilyState.atomFamily(ROLE_ID), (role) => ({
    ...role,
    permissionFlagUniversalIdentifiers,
  }));

  render(
    <I18nProvider i18n={i18n}>
      <Provider store={store}>
        {SETTINGS_ROLE_ITEM_TYPES.map((itemType) => (
          <SettingsRoleItemActionsTableRow
            key={itemType.key}
            roleId={ROLE_ID}
            itemType={itemType}
            permissionFlags={mockedPermissionFlags.map((permissionFlag) =>
              toSettingsRolePermissionsSettingPermission({
                permissionFlag,
                getIcon: () => IconLock,
              }),
            )}
            isEditable
            applicationGrantConstraints={applicationGrantConstraints}
          />
        ))}
      </Provider>
    </I18nProvider>,
  );
};

describe('SettingsRoleItemActionsTableRow', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));

  it('should turn off one workflow action and keep every function action', async () => {
    const user = userEvent.setup();

    renderRows([TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.WORKFLOWS]);

    await user.click(
      screen.getByText('See, run, edit, create, create private, share, delete'),
    );
    await user.click(screen.getByRole('option', { name: 'Delete' }));

    expect(
      screen.getByText('See, run, edit, create, create private, share'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('See, run, edit, create, delete'),
    ).toBeInTheDocument();
  });

  it('should lock the agent actions that Ask AI includes', async () => {
    const user = userEvent.setup();

    renderRows([TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.AI]);

    await user.click(screen.getByText('See, run'));

    expect(screen.getByRole('option', { name: /Run/ })).toBeDisabled();
    expect(screen.getAllByText('Included in Ask AI')).toHaveLength(2);
  });

  it('should keep the workflow action an app requested', async () => {
    const user = userEvent.setup();
    const { WORKFLOWS, 'workflow.run': workflowRun } =
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER;

    renderRows([WORKFLOWS], {
      applicationName: 'Lead enricher',
      requestedRole: { permissionFlagUniversalIdentifiers: [workflowRun] },
      grantedRole: {
        permissionFlagUniversalIdentifiers: [WORKFLOWS, workflowRun],
      },
    });

    await user.click(
      screen.getByText('See, run, edit, create, create private, share, delete'),
    );

    expect(screen.getByRole('option', { name: /Run/ })).toBeDisabled();
    expect(screen.getAllByText('Requested by Lead enricher')).toHaveLength(1);

    await user.click(screen.getByRole('option', { name: 'See' }));

    expect(
      screen
        .getAllByRole('option', { selected: true })
        .map((option) => option.textContent),
    ).toEqual(['RunRequested by Lead enricher']);
  });

  it('should lock every action of a permission an app requested as a whole', async () => {
    const user = userEvent.setup();
    const { WORKFLOWS } = TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER;

    renderRows([WORKFLOWS], {
      applicationName: 'Lead enricher',
      requestedRole: { permissionFlagUniversalIdentifiers: [WORKFLOWS] },
      grantedRole: { permissionFlagUniversalIdentifiers: [WORKFLOWS] },
    });

    await user.click(
      screen.getByText('See, run, edit, create, create private, share, delete'),
    );

    expect(screen.getAllByText('Requested by Lead enricher')).toHaveLength(7);
  });
});
