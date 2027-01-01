import { type ApplicationGrantConstraints } from '@/settings/roles/role-permissions/object-overrides/types/ApplicationGrantConstraints';

export const isObjectRequestedByApplication = ({
  applicationGrantConstraints,
  objectUniversalIdentifier,
}: {
  applicationGrantConstraints: ApplicationGrantConstraints | undefined;
  objectUniversalIdentifier: string;
}): boolean =>
  (
    applicationGrantConstraints?.requestedRole.recordsPermissions?.objects ?? []
  ).some(
    (object) => object.objectUniversalIdentifier === objectUniversalIdentifier,
  );
