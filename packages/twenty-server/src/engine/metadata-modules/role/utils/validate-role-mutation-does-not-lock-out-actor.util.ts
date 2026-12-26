import { type RoleManifest } from 'twenty-shared/application';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { type FlatRolePermissionFlagMaps } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { flatRoleHasPermissionFlag } from 'src/engine/metadata-modules/flat-role/utils/flat-role-has-permission-flag.util';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';

// Non-editable roles are left to the more accurate downstream ROLE_NOT_EDITABLE error
export const validateRoleDeletionDoesNotLockOutActorOrThrow = ({
  flatRole,
  actingRoleIds,
}: {
  flatRole: FlatRole;
  actingRoleIds: string[] | undefined;
}): void => {
  if (!flatRole.isEditable || !actingRoleIds?.includes(flatRole.id)) {
    return;
  }

  throw new PermissionsException(
    PermissionsExceptionMessage.CANNOT_DELETE_OWN_ROLE,
    PermissionsExceptionCode.CANNOT_DELETE_OWN_ROLE,
  );
};

export const validateRoleUpdateDoesNotLockOutActorOrThrow = ({
  flatRole,
  canUpdateAllSettingsUpdate,
  actingRoleIds,
  flatRolePermissionFlagMaps,
}: {
  flatRole: FlatRole;
  canUpdateAllSettingsUpdate: boolean | undefined;
  actingRoleIds: string[] | undefined;
  flatRolePermissionFlagMaps: FlatRolePermissionFlagMaps;
}): void => {
  if (!flatRole.isEditable || !actingRoleIds?.includes(flatRole.id)) {
    return;
  }

  if (canUpdateAllSettingsUpdate !== false || !flatRole.canUpdateAllSettings) {
    return;
  }

  const hasExplicitRolesPermissionFlag = flatRoleHasPermissionFlag({
    flatRole,
    permissionFlagUniversalIdentifier:
      SystemPermissionFlag[PermissionFlagType.ROLES],
    flatRolePermissionFlagMaps,
  });

  if (!hasExplicitRolesPermissionFlag) {
    throw new PermissionsException(
      PermissionsExceptionMessage.CANNOT_REVOKE_OWN_SETTINGS_ACCESS,
      PermissionsExceptionCode.CANNOT_REVOKE_OWN_SETTINGS_ACCESS,
    );
  }
};

export const validateRoleDocumentDoesNotLockOutActorOrThrow = ({
  flatRole,
  roleManifest,
  actingRoleIds,
}: {
  flatRole: Pick<FlatRole, 'id' | 'isEditable' | 'canUpdateAllSettings'>;
  roleManifest: Pick<
    RoleManifest,
    'canUpdateAllSettings' | 'permissionFlagUniversalIdentifiers'
  >;
  actingRoleIds: string[] | undefined;
}): void => {
  if (!flatRole.isEditable || !actingRoleIds?.includes(flatRole.id)) {
    return;
  }

  if (
    roleManifest.canUpdateAllSettings === true ||
    !flatRole.canUpdateAllSettings
  ) {
    return;
  }

  const keepsRolesPermissionFlag = (
    roleManifest.permissionFlagUniversalIdentifiers ?? []
  ).includes(SystemPermissionFlag[PermissionFlagType.ROLES]);

  if (!keepsRolesPermissionFlag) {
    throw new PermissionsException(
      PermissionsExceptionMessage.CANNOT_REVOKE_OWN_SETTINGS_ACCESS,
      PermissionsExceptionCode.CANNOT_REVOKE_OWN_SETTINGS_ACCESS,
    );
  }
};
