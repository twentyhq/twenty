import { type RoleManifest } from 'twenty-shared/application';
import {
  PermissionFlagType,
  SystemPermissionFlag,
} from 'twenty-shared/constants';

import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import {
  PermissionsException,
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';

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
