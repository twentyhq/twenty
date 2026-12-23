import { type DeclaredRoleGrants } from '@/application/effectiveGrantsType';
import { RECORDS_PERMISSION_ACTIONS } from '@/application/recordsPermissionActionType';
import { type RoleGrant } from '@/application/roleGrantType';
import {
  type ApplicationPermissionGrant,
  type ObjectRecordsPermissionsGrant,
  type RecordsPermissionsGrant,
  type RolePermissionGrants,
} from '@/application/rolePermissionGrantsSchema';
import { buildRecordsPermissions } from '@/application/utils/buildRecordsPermissions';
import { isGranted } from '@/application/utils/isGranted';
import { resolveEffectiveGrants } from '@/application/utils/resolveEffectiveGrants';
import { isDefined } from '@/utils/validation/isDefined';

// requested narrowed to what granted covers; a value requested declared stays declared,
// anything else, such as what a row-level rule reaches, only where it differs from the role-wide value
export const restrictGrants = ({
  requested,
  granted,
}: {
  requested: DeclaredRoleGrants;
  granted: DeclaredRoleGrants;
}): RolePermissionGrants => {
  const requestedEffectiveGrants = resolveEffectiveGrants({
    grants: requested,
  });
  const grantedEffectiveGrants = resolveEffectiveGrants({ grants: granted });
  const isKept = (grant: RoleGrant) =>
    isGranted({ effectiveGrants: requestedEffectiveGrants, grant }) &&
    isGranted({ effectiveGrants: grantedEffectiveGrants, grant });

  const recordsPermissions = buildRecordsPermissions((action) =>
    isKept({ type: 'ALL_OBJECT_RECORDS', action }),
  );
  const requestedObjects = requested.recordsPermissions?.objects ?? [];
  const objectUniversalIdentifiers = new Set(
    [...requestedObjects, ...(granted.recordsPermissions?.objects ?? [])].map(
      ({ objectUniversalIdentifier }) => objectUniversalIdentifier,
    ),
  );

  const objects = [...objectUniversalIdentifiers].flatMap(
    (objectUniversalIdentifier): ObjectRecordsPermissionsGrant[] => {
      const requestedObject = requestedObjects.find(
        (object) =>
          object.objectUniversalIdentifier === objectUniversalIdentifier,
      );
      const keptRecordsPermissions = buildRecordsPermissions((action) =>
        isKept({ type: 'OBJECT_RECORDS', objectUniversalIdentifier, action }),
      );
      const declaredRecordsPermissions: RecordsPermissionsGrant =
        Object.fromEntries(
          RECORDS_PERMISSION_ACTIONS.flatMap((action) =>
            requestedObject?.[action] === keptRecordsPermissions[action] ||
            keptRecordsPermissions[action] !== recordsPermissions[action]
              ? [[action, keptRecordsPermissions[action]]]
              : [],
          ),
        );

      return isDefined(requestedObject) ||
        Object.keys(declaredRecordsPermissions).length > 0
        ? [
            {
              objectUniversalIdentifier,
              ...(isDefined(requestedObject?.unreadableFields)
                ? { unreadableFields: requestedObject.unreadableFields }
                : {}),
              ...(isDefined(requestedObject?.uneditableFields)
                ? { uneditableFields: requestedObject.uneditableFields }
                : {}),
              ...declaredRecordsPermissions,
            },
          ]
        : [];
    },
  );

  const canAccessAllApplications = isKept({ type: 'ALL_APPLICATIONS' });
  const requestedApplicationPermissions =
    requested.applicationPermissions ?? [];
  const applicationUniversalIdentifiers = new Set(
    [
      ...requestedApplicationPermissions,
      ...(granted.applicationPermissions ?? []),
    ].map(
      ({ applicationUniversalIdentifier }) => applicationUniversalIdentifier,
    ),
  );

  const applicationPermissions = [...applicationUniversalIdentifiers].flatMap(
    (applicationUniversalIdentifier): ApplicationPermissionGrant[] => {
      const applicationPermission = {
        applicationUniversalIdentifier,
        canAccessApplication: isKept({
          type: 'APPLICATION',
          applicationUniversalIdentifier,
          action: 'canAccessApplication',
        }),
        canAccessAllPermissionFlags: isKept({
          type: 'APPLICATION',
          applicationUniversalIdentifier,
          action: 'canAccessAllPermissionFlags',
        }),
      };
      const isRequested = requestedApplicationPermissions.some(
        (requestedApplicationPermission) =>
          requestedApplicationPermission.applicationUniversalIdentifier ===
          applicationUniversalIdentifier,
      );

      return isRequested ||
        applicationPermission.canAccessApplication !==
          canAccessAllApplications ||
        applicationPermission.canAccessAllPermissionFlags !==
          canAccessAllApplications
        ? [applicationPermission]
        : [];
    },
  );

  return {
    recordsPermissions: { ...recordsPermissions, objects },
    canUpdateAllSettings: isKept({ type: 'ALL_SETTINGS' }),
    canAccessAllTools: isKept({ type: 'ALL_TOOLS' }),
    canAccessAllInboxChannels: isKept({ type: 'ALL_INBOX_CHANNELS' }),
    canAccessAllApplications,
    applicationPermissions,
    permissionFlagUniversalIdentifiers: (
      requested.permissionFlagUniversalIdentifiers ?? []
    ).filter((permissionFlagUniversalIdentifier) =>
      isKept({ type: 'PERMISSION_FLAG', permissionFlagUniversalIdentifier }),
    ),
  };
};
