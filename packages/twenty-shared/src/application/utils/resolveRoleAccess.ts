import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from '@/application/constants/TwentyStandardApplicationUniversalIdentifier';
import { type PermissionFlagPermissionType } from '@/application/permissionFlagManifestType';
import {
  type ApplicationAccess,
  type PermissionFlagReference,
  type RoleAccess,
  type TwentyPermissionFlagAccess,
} from '@/application/roleAccessType';
import { type TwentyPermissionFlag } from '@/application/twentyPermissionFlagType';
import { getGrantingPermissionFlagType } from '@/application/utils/getGrantingPermissionFlagType';
import { TOOL_PERMISSION_FLAGS } from '@/constants/ToolPermissionFlags';
import { TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER } from '@/constants/TwentyPermissionFlagByUniversalIdentifier';
import { TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER } from '@/constants/TwentyPermissionFlagUniversalIdentifier';
import { isDefined } from '@/utils/validation/isDefined';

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

export const isTwentyPermissionFlagGrantedByRoleAccess = ({
  roleAccess,
  permissionFlag,
}: {
  roleAccess: TwentyPermissionFlagAccess;
  permissionFlag: TwentyPermissionFlag;
}): boolean => {
  const permissionFlagType = getGrantingPermissionFlagType(permissionFlag);
  const isHeldByRole = (heldPermissionFlag: TwentyPermissionFlag) =>
    roleAccess.permissionFlagUniversalIdentifiers.includes(
      TWENTY_PERMISSION_FLAG_UNIVERSAL_IDENTIFIER[heldPermissionFlag],
    );

  if (!isDefined(permissionFlagType)) {
    return isHeldByRole(permissionFlag);
  }

  return (
    isHeldByRole(permissionFlag) ||
    isHeldByRole(permissionFlagType) ||
    isGrantedByRoleWideSwitch({
      roleAccess,
      permissionType: TOOL_PERMISSION_FLAGS.includes(permissionFlagType)
        ? 'tool'
        : 'settings',
    })
  );
};

export const isPermissionFlagGrantedByRoleAccess = ({
  roleAccess,
  permissionFlag,
}: {
  roleAccess: RoleAccess;
  permissionFlag: PermissionFlagReference;
}): boolean => {
  const twentyPermissionFlag =
    TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER.get(
      permissionFlag.universalIdentifier,
    );

  if (isDefined(twentyPermissionFlag)) {
    return isTwentyPermissionFlagGrantedByRoleAccess({
      roleAccess,
      permissionFlag: twentyPermissionFlag,
    });
  }

  const { canAccessApplication, canAccessAllPermissionFlags } =
    resolveApplicationAccess({
      roleAccess,
      applicationUniversalIdentifier:
        permissionFlag.applicationUniversalIdentifier,
    });

  return (
    roleAccess.permissionFlagUniversalIdentifiers.includes(
      permissionFlag.universalIdentifier,
    ) ||
    (canAccessApplication && canAccessAllPermissionFlags)
  );
};
