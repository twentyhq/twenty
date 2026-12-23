import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from '@/application/constants/TwentyStandardApplicationUniversalIdentifier';
import {
  type DeclaredRoleGrants,
  type EffectiveGrants,
} from '@/application/effectiveGrantsType';
import { FIELD_PERMISSION_ACTIONS } from '@/application/fieldPermissionActionType';
import { RECORDS_PERMISSION_ACTIONS } from '@/application/recordsPermissionActionType';
import { type PermissionFlagReference } from '@/application/roleAccessType';
import { type RoleGrant } from '@/application/roleGrantType';
import { isGranted } from '@/application/utils/isGranted';
import {
  getEffectiveObjectGrants,
  resolveEffectiveGrants,
} from '@/application/utils/resolveEffectiveGrants';

const APPLICATION_ACCESS_ACTIONS = [
  'canAccessApplication',
  'canAccessAllPermissionFlags',
] as const;

// what either side declares is all that can differ: anything else falls back to the role-wide switches
const listGrantsToCompare = ({
  requested,
  granted,
}: {
  requested: EffectiveGrants;
  granted: EffectiveGrants;
}): RoleGrant[] => {
  const objectUniversalIdentifiers = [
    ...new Set([
      ...Object.keys(requested.objectGrantsByUniversalIdentifier),
      ...Object.keys(granted.objectGrantsByUniversalIdentifier),
    ]),
  ];
  const applicationUniversalIdentifiers = [
    ...new Set([
      ...Object.keys(
        requested.roleAccess.applicationAccessByUniversalIdentifier,
      ),
      ...Object.keys(granted.roleAccess.applicationAccessByUniversalIdentifier),
    ]),
  ].filter(
    (applicationUniversalIdentifier) =>
      applicationUniversalIdentifier !==
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
  );

  return [
    ...RECORDS_PERMISSION_ACTIONS.map((action): RoleGrant => ({
      type: 'ALL_OBJECT_RECORDS',
      action,
    })),
    { type: 'ALL_SETTINGS' },
    { type: 'ALL_TOOLS' },
    { type: 'ALL_APPLICATIONS' },
    { type: 'ALL_INBOX_CHANNELS' },
    ...applicationUniversalIdentifiers.flatMap(
      (applicationUniversalIdentifier) =>
        APPLICATION_ACCESS_ACTIONS.map((action): RoleGrant => ({
          type: 'APPLICATION',
          applicationUniversalIdentifier,
          action,
        })),
    ),
    ...[
      ...new Set(requested.roleAccess.permissionFlagUniversalIdentifiers),
    ].map((permissionFlagUniversalIdentifier): RoleGrant => ({
      type: 'PERMISSION_FLAG',
      permissionFlagUniversalIdentifier,
    })),
    ...objectUniversalIdentifiers.flatMap(
      (objectUniversalIdentifier): RoleGrant[] => {
        const requestedObjectGrants = getEffectiveObjectGrants({
          effectiveGrants: requested,
          objectUniversalIdentifier,
        });
        const grantedObjectGrants = getEffectiveObjectGrants({
          effectiveGrants: granted,
          objectUniversalIdentifier,
        });
        const isReachedByRequested = RECORDS_PERMISSION_ACTIONS.some(
          (action) => requestedObjectGrants.reachableRecordsPermissions[action],
        );
        const restrictedFieldUniversalIdentifiers = [
          ...new Set([
            ...requestedObjectGrants.unreadableFields,
            ...requestedObjectGrants.uneditableFields,
            ...grantedObjectGrants.unreadableFields,
            ...grantedObjectGrants.uneditableFields,
          ]),
        ];

        return [
          ...RECORDS_PERMISSION_ACTIONS.map((action): RoleGrant => ({
            type: 'OBJECT_RECORDS',
            objectUniversalIdentifier,
            action,
          })),
          ...(isReachedByRequested
            ? [
                {
                  type: 'ROW_LEVEL_RESTRICTION',
                  objectUniversalIdentifier,
                  restrictionSignature:
                    requestedObjectGrants.rowLevelRestrictionSignature,
                } as const,
              ]
            : []),
          ...restrictedFieldUniversalIdentifiers.flatMap(
            (fieldUniversalIdentifier) =>
              FIELD_PERMISSION_ACTIONS.map((action): RoleGrant => ({
                type: 'FIELD_VALUE',
                objectUniversalIdentifier,
                fieldUniversalIdentifier,
                action,
              })),
          ),
        ];
      },
    ),
  ];
};

// what requested grants that granted does not
export const diffGrants = ({
  requested,
  granted,
  permissionFlags = [],
}: {
  requested: DeclaredRoleGrants;
  granted: DeclaredRoleGrants;
  permissionFlags?: PermissionFlagReference[];
}): RoleGrant[] => {
  const requestedEffectiveGrants = resolveEffectiveGrants({
    grants: requested,
  });
  const grantedEffectiveGrants = resolveEffectiveGrants({ grants: granted });

  return listGrantsToCompare({
    requested: requestedEffectiveGrants,
    granted: grantedEffectiveGrants,
  }).filter(
    (grant) =>
      isGranted({
        effectiveGrants: requestedEffectiveGrants,
        grant,
        permissionFlags,
      }) &&
      !isGranted({
        effectiveGrants: grantedEffectiveGrants,
        grant,
        permissionFlags,
      }),
  );
};
