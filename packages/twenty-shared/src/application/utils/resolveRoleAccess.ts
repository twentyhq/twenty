import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from '@/application/constants/TwentyStandardApplicationUniversalIdentifier';
import { type PermissionFlagPermissionType } from '@/application/permissionFlagManifestType';
import {
  type ApplicationAccess,
  type PermissionFlagReference,
  type RoleAccess,
  type TwentyPermissionFlagAccess,
} from '@/application/roleAccessType';
import { type PermissionFlagType } from '@/constants/PermissionFlagType';
import { SystemPermissionFlag } from '@/constants/SystemPermissionFlag';
import { TOOL_PERMISSION_FLAGS } from '@/constants/ToolPermissionFlags';

// Everyone reaches Twenty's application, whose flags follow the role-wide
// switches; every other application, the workspace's own included, follows
// the role's default and per-application entries

const isGrantedByRoleWideSwitch = ({
  roleAccess,
  permissionType,
}: {
  roleAccess: TwentyPermissionFlagAccess;
  permissionType: PermissionFlagPermissionType;
}): boolean =>
  permissionType === 'tool'
    ? roleAccess.canAccessAllTools
    : roleAccess.canUpdateAllSettings;

// default plus override, as for objects
export const resolveApplicationAccess = ({
  roleAccess,
  applicationUniversalIdentifier,
}: {
  roleAccess: Pick<
    RoleAccess,
    'canAccessAllApplications' | 'applicationAccessByUniversalIdentifier'
  >;
  applicationUniversalIdentifier: string;
}): ApplicationAccess =>
  roleAccess.applicationAccessByUniversalIdentifier[
    applicationUniversalIdentifier
  ] ?? {
    canAccessApplication: roleAccess.canAccessAllApplications,
    canAccessAllPermissionFlags: roleAccess.canAccessAllApplications,
  };

export const isApplicationAuthorizedByRoleAccess = ({
  roleAccess,
  applicationUniversalIdentifier,
}: {
  roleAccess: Pick<
    RoleAccess,
    'canAccessAllApplications' | 'applicationAccessByUniversalIdentifier'
  >;
  applicationUniversalIdentifier: string;
}): boolean =>
  applicationUniversalIdentifier ===
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER ||
  resolveApplicationAccess({ roleAccess, applicationUniversalIdentifier })
    .canAccessApplication;

export const isPermissionFlagGrantedByRoleAccess = ({
  roleAccess,
  permissionFlag,
}: {
  roleAccess: RoleAccess;
  permissionFlag: PermissionFlagReference;
}): boolean => {
  if (
    roleAccess.permissionFlagUniversalIdentifiers.includes(
      permissionFlag.universalIdentifier,
    )
  ) {
    return true;
  }

  if (
    permissionFlag.applicationUniversalIdentifier ===
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
  ) {
    return isGrantedByRoleWideSwitch({
      roleAccess,
      permissionType: permissionFlag.permissionType,
    });
  }

  const { canAccessApplication, canAccessAllPermissionFlags } =
    resolveApplicationAccess({
      roleAccess,
      applicationUniversalIdentifier:
        permissionFlag.applicationUniversalIdentifier,
    });

  return canAccessApplication && canAccessAllPermissionFlags;
};

export const isTwentyPermissionFlagGrantedByRoleAccess = ({
  roleAccess,
  permissionFlag,
}: {
  roleAccess: TwentyPermissionFlagAccess;
  permissionFlag: PermissionFlagType;
}): boolean =>
  roleAccess.permissionFlagUniversalIdentifiers.includes(
    SystemPermissionFlag[permissionFlag],
  ) ||
  isGrantedByRoleWideSwitch({
    roleAccess,
    permissionType: TOOL_PERMISSION_FLAGS.includes(permissionFlag)
      ? 'tool'
      : 'settings',
  });
