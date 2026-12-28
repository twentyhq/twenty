import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';
import { type ObjectOverrideConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ObjectOverrideConstraints';
import { getObjectOperations } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperations';

// What the app asks for and was granted is required; a pending ask isn't granted yet
export const getObjectOverrideConstraints = ({
  applicationGrantConstraints: { requestedRole, grantedRole, requiredReason },
  objectUniversalIdentifier,
}: {
  applicationGrantConstraints: ApplicationGrantConstraints;
  objectUniversalIdentifier?: string;
}): ObjectOverrideConstraints => {
  const grantedOperations = getObjectOperations({
    role: grantedRole,
    objectUniversalIdentifier,
  });

  return {
    requiredOperations: getObjectOperations({
      role: requestedRole,
      objectUniversalIdentifier,
    }).filter((operation) => grantedOperations.includes(operation)),
    requiredReason,
    isRequestedObject: (requestedRole.recordsPermissions?.objects ?? []).some(
      (object) =>
        object.objectUniversalIdentifier === objectUniversalIdentifier,
    ),
  };
};
