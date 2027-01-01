import { PERMISSION_FLAG_TYPES_MADE_OF_ACTIONS } from '@/settings/roles/role-permissions/permission-flags/constants/PermissionFlagTypesMadeOfActions';
import { TWENTY_ROLE_PERMISSION_FLAG_TYPES } from '@/settings/roles/role-permissions/permission-flags/constants/TwentyRolePermissionFlagTypes';
import { type SettingsRoleItemTypeAction } from '@/settings/roles/role-permissions/permission-flags/constants/SettingsRoleItemTypes';
import { type SettingsRolePermissionsSettingPermission } from '@/settings/roles/role-permissions/permission-flags/types/SettingsRolePermissionsSettingPermission';
import { i18n } from '@lingui/core';
import {
  getGrantingPermissionFlagType,
  type RoleManifest,
} from 'twenty-shared/application';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

export type RoleItemAction = SettingsRoleItemTypeAction & {
  isGranted: boolean;
  // Label of the wider access that already includes the action, which cannot be turned off alone
  includedInLabel?: string;
  isRequired: boolean;
};

// Actions the workspace has no permission flag for yet are left out, the server would refuse them
export const getRoleItemActions = ({
  role,
  actions,
  permissionFlags,
  requiredUniversalIdentifiers = [],
}: {
  role: Pick<
    RoleManifest,
    | 'canUpdateAllSettings'
    | 'canAccessAllTools'
    | 'permissionFlagUniversalIdentifiers'
  >;
  actions: SettingsRoleItemTypeAction[];
  permissionFlags: SettingsRolePermissionsSettingPermission[];
  requiredUniversalIdentifiers?: string[];
}): RoleItemAction[] => {
  const findPermissionFlag = (universalIdentifier: string) =>
    permissionFlags.find(
      (permissionFlag) =>
        permissionFlag.universalIdentifier === universalIdentifier,
    );
  const isHeld = (universalIdentifier: string) =>
    role.permissionFlagUniversalIdentifiers?.includes(universalIdentifier) ??
    false;

  return actions.flatMap((action) => {
    const { itemPermissionFlag } = action;
    const universalIdentifier =
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[itemPermissionFlag];
    const permissionFlag = findPermissionFlag(universalIdentifier);

    if (!isDefined(permissionFlag)) {
      return [];
    }

    const grantingPermissionFlagType =
      getGrantingPermissionFlagType(itemPermissionFlag);

    if (!isDefined(grantingPermissionFlagType)) {
      return [
        {
          ...action,
          isGranted: isHeld(universalIdentifier),
          isRequired:
            requiredUniversalIdentifiers.includes(universalIdentifier),
        },
      ];
    }

    const grantingUniversalIdentifier =
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[grantingPermissionFlagType];
    const isRequired = [universalIdentifier, grantingUniversalIdentifier].some(
      (identifier) => requiredUniversalIdentifiers.includes(identifier),
    );

    const { allAccessField, allAccessLabel } =
      TWENTY_ROLE_PERMISSION_FLAG_TYPES[
        permissionFlag.permissionType === 'settings' ? 'settings' : 'tool'
      ];

    if (role[allAccessField] === true) {
      return [
        {
          ...action,
          isGranted: true,
          includedInLabel: i18n._(allAccessLabel),
          isRequired,
        },
      ];
    }

    if (!isHeld(grantingUniversalIdentifier)) {
      return [
        { ...action, isGranted: isHeld(universalIdentifier), isRequired },
      ];
    }

    return [
      {
        ...action,
        isGranted: true,
        includedInLabel: PERMISSION_FLAG_TYPES_MADE_OF_ACTIONS.includes(
          grantingPermissionFlagType,
        )
          ? undefined
          : findPermissionFlag(grantingUniversalIdentifier)?.label,
        isRequired,
      },
    ];
  });
};
