import { SETTINGS_ROLE_ITEM_TYPES } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';
import { getRoleItemActions } from '@/settings/roles/role-permissions/permission-flags/utils/getRoleItemActions';
import { toSettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/utils/toSettingsRolePermissionsSettingPermission';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { IconLock } from 'twenty-ui/icon';
import { mockedPermissionFlags } from '~/testing/mock-data/permission-flags';
import { dynamicActivate } from '~/utils/i18n/dynamicActivate';

const permissionFlags = mockedPermissionFlags.map((permissionFlag) =>
  toSettingsRolePermissionsSettingPermission({
    permissionFlag,
    getIcon: () => IconLock,
  }),
);

const getActions = (
  itemTypeKey: string,
  role: Parameters<typeof getRoleItemActions>[0]['role'],
  availablePermissionFlags = permissionFlags,
) =>
  getRoleItemActions({
    role,
    actions:
      SETTINGS_ROLE_ITEM_TYPES.find(({ key }) => key === itemTypeKey)
        ?.actions ?? [],
    permissionFlags: availablePermissionFlags,
  }).map(({ itemPermissionFlag, isGranted, includedInLabel }) => ({
    itemPermissionFlag,
    isGranted,
    includedInLabel,
  }));

describe('getRoleItemActions', () => {
  beforeAll(() => dynamicActivate(SOURCE_LOCALE));

  it('should grant only the actions the role holds', () => {
    expect(
      getActions('view', {
        permissionFlagUniversalIdentifiers: [
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER['view.update'],
        ],
      }),
    ).toEqual([
      { itemPermissionFlag: 'view.update', isGranted: true },
      { itemPermissionFlag: 'view.create', isGranted: false },
      { itemPermissionFlag: 'view.delete', isGranted: false },
    ]);
  });

  it('should leave every action changeable under a broad flag made of actions', () => {
    const actions = getActions('workflow', {
      permissionFlagUniversalIdentifiers: [
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.WORKFLOWS,
      ],
    });

    expect(actions).toHaveLength(6);
    expect(
      actions.every(
        ({ isGranted, includedInLabel }) =>
          isGranted && includedInLabel === undefined,
      ),
    ).toBe(true);
  });

  it('should name the wider flag that already includes an action', () => {
    expect(
      getActions('agent', {
        permissionFlagUniversalIdentifiers: [
          TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.AI,
        ],
      }).filter(({ isGranted }) => isGranted),
    ).toEqual([
      {
        itemPermissionFlag: 'agent.read',
        isGranted: true,
        includedInLabel: 'Ask AI',
      },
      {
        itemPermissionFlag: 'agent.run',
        isGranted: true,
        includedInLabel: 'Ask AI',
      },
    ]);
  });

  it.each([
    ['DATA_MODEL', 'Data Model'],
    ['LAYOUTS', undefined],
  ] as const)(
    'should grant record pages through %s, locked by %s',
    (heldFlag, includedInLabel) => {
      expect(
        getActions('recordLayout', {
          permissionFlagUniversalIdentifiers: [
            TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[heldFlag],
          ],
        }),
      ).toEqual([
        {
          itemPermissionFlag: 'recordLayout.update',
          isGranted: true,
          includedInLabel,
        },
      ]);
    },
  );

  it('should include every webhook action in the Developers flag', () => {
    const actions = getActions('webhook', {
      permissionFlagUniversalIdentifiers: [
        TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER.API_KEYS_AND_WEBHOOKS,
      ],
    });

    expect(actions).toHaveLength(4);
    expect(
      actions.every(
        ({ isGranted, includedInLabel }) =>
          isGranted && includedInLabel === 'Developers',
      ),
    ).toBe(true);
  });

  it('should include every action of a role that has all settings pages', () => {
    expect(
      getActions('logicFunction', { canUpdateAllSettings: true }).every(
        ({ isGranted, includedInLabel }) =>
          isGranted && includedInLabel === 'All settings pages',
      ),
    ).toBe(true);
  });

  it('should leave out actions the workspace has no permission flag for', () => {
    expect(getActions('workflow', {}, [])).toEqual([]);
  });
});
