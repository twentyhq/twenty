import { getPermissionFlagsWithoutItemActions } from '@/settings/roles/role-permissions/permission-flags/utils/getPermissionFlagsWithoutItemActions';
import { isItemPermissionFlag } from '@/settings/roles/role-permissions/permission-flags/utils/isItemPermissionFlag';
import { toSettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/utils/toSettingsRolePermissionsSettingPermission';
import { IconLock } from 'twenty-ui/icon';
import { mockedPermissionFlags } from '~/testing/mock-data/permission-flags';

const permissionFlags = mockedPermissionFlags.map((permissionFlag) =>
  toSettingsRolePermissionsSettingPermission({
    permissionFlag,
    getIcon: () => IconLock,
  }),
);

describe('getPermissionFlagsWithoutItemActions', () => {
  it('should leave out the actions and the broad flags they replace', () => {
    expect(
      getPermissionFlagsWithoutItemActions(permissionFlags).map(
        ({ label }) => label,
      ),
    ).toEqual([
      'Developers',
      'Workspace',
      'AI',
      'Ask AI',
      'Upload Files',
      'Send Email',
      'Data Model',
    ]);
  });

  it('should keep the broad flags of a workspace without action flags', () => {
    const broadPermissionFlags = permissionFlags.filter(
      (permissionFlag) => !isItemPermissionFlag(permissionFlag),
    );

    expect(getPermissionFlagsWithoutItemActions(broadPermissionFlags)).toEqual(
      broadPermissionFlags,
    );
  });
});
