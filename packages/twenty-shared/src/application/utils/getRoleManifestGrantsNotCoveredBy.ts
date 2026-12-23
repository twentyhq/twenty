import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from '@/application/constants/TwentyStandardApplicationUniversalIdentifier';
import { inboxChannelPermissionSchema } from '@/application/inboxChannelPermissionSchema';
import { OBJECT_PERMISSION_ACTIONS } from '@/application/objectPermissionActionType';
import { type PermissionFlagManifest } from '@/application/permissionFlagManifestType';
import { type RoleAccess } from '@/application/roleAccessType';
import { type RoleManifestGrant } from '@/application/roleManifestGrantType';
import { type LegacyCompliantRoleManifest } from '@/application/roleManifestType';
import {
  getEffectiveObjectPermissionsFromRoleManifest,
  ROLE_LEVEL_FLAG_BY_OBJECT_PERMISSION_ACTION,
} from '@/application/utils/getEffectiveObjectPermissionsFromRoleManifest';
import { buildRoleAccessFromGrants } from '@/application/utils/buildRoleAccessFromGrants';
import { getRowLevelRestrictionSignature } from '@/application/utils/getRowLevelRestrictionSignature';
import {
  isPermissionFlagGrantedByRoleAccess,
  isTwentyPermissionFlagGrantedByRoleAccess,
  resolveApplicationAccess,
} from '@/application/utils/resolveRoleAccess';
import { type PermissionFlagType } from '@/constants/PermissionFlagType';
import { SystemPermissionFlag } from '@/constants/SystemPermissionFlag';
import { isDefined } from '@/utils/validation/isDefined';

const haveSameRowLevelRestriction = ({
  roleSignature,
  supersetSignature,
}: {
  roleSignature: string[];
  supersetSignature: string[];
}): boolean =>
  roleSignature.length === supersetSignature.length &&
  roleSignature.every(
    (predicateSignature, index) =>
      predicateSignature === supersetSignature[index],
  );

const getRoleLevelGrantsNotCoveredBy = ({
  role,
  superset,
}: {
  role: LegacyCompliantRoleManifest;
  superset: LegacyCompliantRoleManifest;
}): RoleManifestGrant[] => [
  ...OBJECT_PERMISSION_ACTIONS.filter((action) => {
    const roleLevelFlag = ROLE_LEVEL_FLAG_BY_OBJECT_PERMISSION_ACTION[action];

    return role[roleLevelFlag] && !superset[roleLevelFlag];
  }).map<RoleManifestGrant>((action) => ({
    type: 'ALL_OBJECT_RECORDS',
    action,
  })),
  ...(role.canUpdateAllSettings && !superset.canUpdateAllSettings
    ? [{ type: 'ALL_SETTINGS' } as const]
    : []),
  ...(role.canAccessAllTools && !superset.canAccessAllTools
    ? [{ type: 'ALL_TOOLS' } as const]
    : []),
  ...(role.canAccessAllApplications && !superset.canAccessAllApplications
    ? [{ type: 'ALL_APPLICATIONS' } as const]
    : []),
  ...(inboxChannelPermissionSchema.parse(role) &&
  !inboxChannelPermissionSchema.parse(superset)
    ? [{ type: 'ALL_INBOX_CHANNELS' } as const]
    : []),
];

type ApplicationPermissionFlagDescriptor = Pick<
  PermissionFlagManifest,
  'universalIdentifier' | 'permissionType'
>;

const toRoleAccess = (role: LegacyCompliantRoleManifest) =>
  buildRoleAccessFromGrants({ grants: role, source: 'role' });

const APPLICATION_ACCESS_ACTIONS = [
  'canAccessApplication',
  'canAccessAllPermissionFlags',
] as const;

// Twenty's application is reached by every role, so only installed ones are compared
const getApplicationGrantsNotCoveredBy = ({
  role,
  superset,
}: {
  role: LegacyCompliantRoleManifest;
  superset: LegacyCompliantRoleManifest;
}): RoleManifestGrant[] => {
  const roleAccess = toRoleAccess(role);
  const supersetAccess = toRoleAccess(superset);
  const applicationUniversalIdentifiers = new Set([
    ...Object.keys(roleAccess.applicationAccessByUniversalIdentifier),
    ...Object.keys(supersetAccess.applicationAccessByUniversalIdentifier),
  ]);
  // flags are only reached through the application itself
  const resolveEffectiveApplicationAccess = (
    access: RoleAccess,
    applicationUniversalIdentifier: string,
  ) => {
    const { canAccessApplication, canAccessAllPermissionFlags } =
      resolveApplicationAccess({
        roleAccess: access,
        applicationUniversalIdentifier,
      });

    return {
      canAccessApplication,
      canAccessAllPermissionFlags:
        canAccessApplication && canAccessAllPermissionFlags,
    };
  };

  return [...applicationUniversalIdentifiers]
    .filter(
      (applicationUniversalIdentifier) =>
        applicationUniversalIdentifier !==
        TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
    )
    .flatMap((applicationUniversalIdentifier) => {
      const roleApplicationAccess = resolveEffectiveApplicationAccess(
        roleAccess,
        applicationUniversalIdentifier,
      );
      const supersetApplicationAccess = resolveEffectiveApplicationAccess(
        supersetAccess,
        applicationUniversalIdentifier,
      );

      return APPLICATION_ACCESS_ACTIONS.filter(
        (action) =>
          roleApplicationAccess[action] && !supersetApplicationAccess[action],
      ).map<RoleManifestGrant>((action) => ({
        type: 'APPLICATION',
        applicationUniversalIdentifier,
        action,
      }));
    });
};

const TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER = new Map<
  string,
  PermissionFlagType
>(
  Object.entries(SystemPermissionFlag).map(
    ([permissionFlag, universalIdentifier]) =>
      [universalIdentifier, permissionFlag as PermissionFlagType] as const,
  ),
);

// a flag neither Twenty's nor the application's is only covered when the superset lists it
const getPermissionFlagGrantsNotCoveredBy = ({
  role,
  superset,
  applicationUniversalIdentifier,
  applicationPermissionFlags,
}: {
  role: LegacyCompliantRoleManifest;
  superset: LegacyCompliantRoleManifest;
  applicationUniversalIdentifier: string;
  applicationPermissionFlags: ApplicationPermissionFlagDescriptor[];
}): RoleManifestGrant[] => {
  const supersetAccess = toRoleAccess(superset);
  const isCoveredBySuperset = (permissionFlagUniversalIdentifier: string) => {
    const twentyPermissionFlag =
      TWENTY_PERMISSION_FLAG_BY_UNIVERSAL_IDENTIFIER.get(
        permissionFlagUniversalIdentifier,
      );

    if (isDefined(twentyPermissionFlag)) {
      return isTwentyPermissionFlagGrantedByRoleAccess({
        roleAccess: supersetAccess,
        permissionFlag: twentyPermissionFlag,
      });
    }

    const applicationPermissionFlag = applicationPermissionFlags.find(
      ({ universalIdentifier }) =>
        universalIdentifier === permissionFlagUniversalIdentifier,
    );

    return isDefined(applicationPermissionFlag)
      ? isPermissionFlagGrantedByRoleAccess({
          roleAccess: supersetAccess,
          permissionFlag: {
            universalIdentifier: permissionFlagUniversalIdentifier,
            permissionType: applicationPermissionFlag.permissionType ?? 'tool',
            applicationUniversalIdentifier,
          },
        })
      : supersetAccess.permissionFlagUniversalIdentifiers.includes(
          permissionFlagUniversalIdentifier,
        );
  };

  return [...new Set(role.permissionFlagUniversalIdentifiers ?? [])]
    .filter(
      (permissionFlagUniversalIdentifier) =>
        !isCoveredBySuperset(permissionFlagUniversalIdentifier),
    )
    .map((permissionFlagUniversalIdentifier) => ({
      type: 'PERMISSION_FLAG',
      permissionFlagUniversalIdentifier,
    }));
};

const getObjectGrantsNotCoveredBy = ({
  role,
  superset,
}: {
  role: LegacyCompliantRoleManifest;
  superset: LegacyCompliantRoleManifest;
}): RoleManifestGrant[] => {
  const objectUniversalIdentifiers = new Set([
    ...[
      ...(role.objectPermissions ?? []),
      ...(superset.objectPermissions ?? []),
    ].map((permission) => permission.objectUniversalIdentifier),
    ...(superset.rowLevelPermissionPredicates ?? []).map(
      (predicate) => predicate.objectUniversalIdentifier,
    ),
  ]);

  return [...objectUniversalIdentifiers].flatMap(
    (objectUniversalIdentifier): RoleManifestGrant[] => {
      const roleEffectivePermissions =
        getEffectiveObjectPermissionsFromRoleManifest({
          role,
          objectUniversalIdentifier,
        });
      const supersetEffectivePermissions =
        getEffectiveObjectPermissionsFromRoleManifest({
          role: superset,
          objectUniversalIdentifier,
        });

      const objectRecordGrants = OBJECT_PERMISSION_ACTIONS.filter(
        (action) =>
          roleEffectivePermissions[action] &&
          !supersetEffectivePermissions[action],
      ).map<RoleManifestGrant>((action) => ({
        type: 'OBJECT_RECORDS',
        objectUniversalIdentifier,
        action,
      }));

      const roleReachesObject = OBJECT_PERMISSION_ACTIONS.some(
        (action) => roleEffectivePermissions[action],
      );
      const supersetSignature = getRowLevelRestrictionSignature({
        role: superset,
        objectUniversalIdentifier,
      });
      const roleSignature = getRowLevelRestrictionSignature({
        role,
        objectUniversalIdentifier,
      });

      const escapesRowLevelRestriction =
        roleReachesObject &&
        supersetSignature.length > 0 &&
        !haveSameRowLevelRestriction({ roleSignature, supersetSignature });

      return escapesRowLevelRestriction
        ? [
            ...objectRecordGrants,
            { type: 'ROW_LEVEL_RESTRICTION', objectUniversalIdentifier },
          ]
        : objectRecordGrants;
    },
  );
};

const getFieldGrantsNotCoveredBy = ({
  role,
  superset,
}: {
  role: LegacyCompliantRoleManifest;
  superset: LegacyCompliantRoleManifest;
}): RoleManifestGrant[] =>
  (superset.fieldPermissions ?? []).flatMap(
    (supersetFieldPermission): RoleManifestGrant[] => {
      const { objectUniversalIdentifier, fieldUniversalIdentifier } =
        supersetFieldPermission;
      const roleEffectivePermissions =
        getEffectiveObjectPermissionsFromRoleManifest({
          role,
          objectUniversalIdentifier,
        });
      const roleFieldPermission = role.fieldPermissions?.find(
        (permission) =>
          permission.objectUniversalIdentifier === objectUniversalIdentifier &&
          permission.fieldUniversalIdentifier === fieldUniversalIdentifier,
      );

      const escapesReadRestriction =
        supersetFieldPermission.canReadFieldValue === false &&
        roleEffectivePermissions.canReadObjectRecords &&
        roleFieldPermission?.canReadFieldValue !== false;
      const escapesUpdateRestriction =
        supersetFieldPermission.canUpdateFieldValue === false &&
        roleEffectivePermissions.canUpdateObjectRecords &&
        roleFieldPermission?.canUpdateFieldValue !== false;

      return [
        ...(escapesReadRestriction
          ? ([
              {
                type: 'FIELD_VALUE',
                objectUniversalIdentifier,
                fieldUniversalIdentifier,
                action: 'canReadFieldValue',
              },
            ] as const)
          : []),
        ...(escapesUpdateRestriction
          ? ([
              {
                type: 'FIELD_VALUE',
                objectUniversalIdentifier,
                fieldUniversalIdentifier,
                action: 'canUpdateFieldValue',
              },
            ] as const)
          : []),
      ];
    },
  );

export const getRoleManifestGrantsNotCoveredBy = ({
  role,
  superset,
  applicationUniversalIdentifier,
  applicationPermissionFlags,
}: {
  role: LegacyCompliantRoleManifest;
  superset: LegacyCompliantRoleManifest;
  applicationUniversalIdentifier: string;
  applicationPermissionFlags: ApplicationPermissionFlagDescriptor[];
}): RoleManifestGrant[] => [
  ...getRoleLevelGrantsNotCoveredBy({ role, superset }),
  ...getApplicationGrantsNotCoveredBy({ role, superset }),
  ...getPermissionFlagGrantsNotCoveredBy({
    role,
    superset,
    applicationUniversalIdentifier,
    applicationPermissionFlags,
  }),
  ...getObjectGrantsNotCoveredBy({ role, superset }),
  ...getFieldGrantsNotCoveredBy({ role, superset }),
];
