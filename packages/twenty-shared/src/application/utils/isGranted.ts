import { type EffectiveGrants } from '@/application/effectiveGrantsType';
import { type PermissionFlagReference } from '@/application/roleAccessType';
import { type RoleGrant } from '@/application/roleGrantType';
import { getEffectiveObjectGrants } from '@/application/utils/resolveEffectiveGrants';
import {
  isPermissionFlagGrantedByRoleAccess,
  isTwentyPermissionFlagGrantedByRoleAccess,
  resolveApplicationAccess,
} from '@/application/utils/resolveRoleAccess';
import { TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER } from '@/constants/TwentyPermissionFlagByUniversalIdentifier';
import { isDefined } from '@/utils/validation/isDefined';

const isPermissionFlagGranted = ({
  effectiveGrants: { roleAccess },
  permissionFlagUniversalIdentifier,
  permissionFlags,
}: {
  effectiveGrants: Pick<EffectiveGrants, 'roleAccess'>;
  permissionFlagUniversalIdentifier: string;
  permissionFlags: PermissionFlagReference[];
}): boolean => {
  const twentyPermissionFlag =
    TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER.get(
      permissionFlagUniversalIdentifier,
    );

  if (isDefined(twentyPermissionFlag)) {
    return isTwentyPermissionFlagGrantedByRoleAccess({
      roleAccess,
      permissionFlag: twentyPermissionFlag,
    });
  }

  const permissionFlag = permissionFlags.find(
    ({ universalIdentifier }) =>
      universalIdentifier === permissionFlagUniversalIdentifier,
  );

  return isDefined(permissionFlag)
    ? isPermissionFlagGrantedByRoleAccess({ roleAccess, permissionFlag })
    : roleAccess.permissionFlagUniversalIdentifiers.includes(
        permissionFlagUniversalIdentifier,
      );
};

const haveSameRowLevelRestriction = ({
  leftSignature,
  rightSignature,
}: {
  leftSignature: string[];
  rightSignature: string[];
}): boolean =>
  leftSignature.length === rightSignature.length &&
  leftSignature.every(
    (predicateSignature, index) => predicateSignature === rightSignature[index],
  );

export const isGranted = ({
  effectiveGrants,
  grant,
  permissionFlags = [],
}: {
  effectiveGrants: EffectiveGrants;
  grant: RoleGrant;
  permissionFlags?: PermissionFlagReference[];
}): boolean => {
  const { roleAccess } = effectiveGrants;

  switch (grant.type) {
    case 'ALL_OBJECT_RECORDS':
      return effectiveGrants.recordsPermissions[grant.action];
    case 'ALL_SETTINGS':
      return roleAccess.canUpdateAllSettings;
    case 'ALL_TOOLS':
      return roleAccess.canAccessAllTools;
    case 'ALL_APPLICATIONS':
      return roleAccess.canAccessAllApplications;
    case 'ALL_INBOX_CHANNELS':
      return effectiveGrants.canAccessAllInboxChannels;
    case 'APPLICATION': {
      const { canAccessApplication, canAccessAllPermissionFlags } =
        resolveApplicationAccess({
          roleAccess,
          applicationUniversalIdentifier: grant.applicationUniversalIdentifier,
        });

      // flags are only reached through the application itself
      return grant.action === 'canAccessApplication'
        ? canAccessApplication
        : canAccessApplication && canAccessAllPermissionFlags;
    }
    case 'PERMISSION_FLAG':
      return isPermissionFlagGranted({
        effectiveGrants,
        permissionFlagUniversalIdentifier:
          grant.permissionFlagUniversalIdentifier,
        permissionFlags,
      });
    case 'OBJECT_RECORDS':
      return getEffectiveObjectGrants({
        effectiveGrants,
        objectUniversalIdentifier: grant.objectUniversalIdentifier,
      }).reachableRecordsPermissions[grant.action];
    case 'FIELD_VALUE': {
      const {
        reachableRecordsPermissions,
        unreadableFields,
        uneditableFields,
      } = getEffectiveObjectGrants({
        effectiveGrants,
        objectUniversalIdentifier: grant.objectUniversalIdentifier,
      });
      const isReadable =
        reachableRecordsPermissions.canReadAllRecords &&
        !unreadableFields.includes(grant.fieldUniversalIdentifier);

      return grant.action === 'canReadFieldValue'
        ? isReadable
        : isReadable &&
            reachableRecordsPermissions.canUpdateAllRecords &&
            !uneditableFields.includes(grant.fieldUniversalIdentifier);
    }
    case 'ROW_LEVEL_RESTRICTION': {
      const { rowLevelRestrictionSignature } = getEffectiveObjectGrants({
        effectiveGrants,
        objectUniversalIdentifier: grant.objectUniversalIdentifier,
      });

      return (
        rowLevelRestrictionSignature.length === 0 ||
        haveSameRowLevelRestriction({
          leftSignature: rowLevelRestrictionSignature,
          rightSignature: grant.restrictionSignature,
        })
      );
    }
  }
};
