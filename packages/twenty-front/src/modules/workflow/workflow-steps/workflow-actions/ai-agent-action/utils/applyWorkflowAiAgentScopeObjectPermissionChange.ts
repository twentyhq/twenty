import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { type AiRunScope } from 'twenty-shared/ai';
import {
  type ObjectRecordsPermissionsGrant,
  RECORDS_PERMISSION_ACTIONS,
} from 'twenty-shared/application';
import { isDefined, removePropertiesFromRecord } from 'twenty-shared/utils';

// removing drops the grant instead of denying it, so a broader grant still applies;
// changing records needs reading them, so removing reading removes every change
export const applyWorkflowAiAgentScopeObjectPermissionChange = ({
  scope = {},
  objectUniversalIdentifier,
  operation,
  isGranted,
}: {
  scope: AiRunScope | undefined;
  objectUniversalIdentifier: string | null;
  operation: SettingsRoleObjectPermissionKey;
  isGranted: boolean;
}): AiRunScope => {
  const removedActions =
    operation === 'canReadAllRecords'
      ? [...RECORDS_PERMISSION_ACTIONS]
      : [operation];
  const recordsPermissions = scope.recordsPermissions ?? {};

  if (!isDefined(objectUniversalIdentifier)) {
    return {
      ...scope,
      recordsPermissions: isGranted
        ? {
            ...recordsPermissions,
            [operation]: true,
            canReadAllRecords: true,
          }
        : removePropertiesFromRecord(recordsPermissions, removedActions),
    };
  }

  const objects = recordsPermissions.objects ?? [];
  const otherObjects = objects.filter(
    (object) => object.objectUniversalIdentifier !== objectUniversalIdentifier,
  );
  const existingObject = objects.find(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  ) ?? { objectUniversalIdentifier };

  const changedObject: ObjectRecordsPermissionsGrant = isGranted
    ? { ...existingObject, [operation]: true, canReadAllRecords: true }
    : removePropertiesFromRecord(existingObject, removedActions);

  const hasRemainingPermission = RECORDS_PERMISSION_ACTIONS.some((action) =>
    isDefined(changedObject[action]),
  );

  return {
    ...scope,
    recordsPermissions: {
      ...recordsPermissions,
      objects: hasRemainingPermission
        ? [...otherObjects, changedObject]
        : otherObjects,
    },
  };
};
