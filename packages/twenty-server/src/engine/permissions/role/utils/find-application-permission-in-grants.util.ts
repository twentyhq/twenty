import { type ApplicationGrants } from 'src/engine/permissions/role/types/application-grants.type';
import { type ApplicationPermission } from 'src/engine/permissions/role/types/application-permission.type';

export const findApplicationPermissionInGrants = ({
  applicationGrants,
  applicationUniversalIdentifier,
}: {
  applicationGrants: ApplicationGrants;
  applicationUniversalIdentifier: string;
}): ApplicationPermission | undefined =>
  applicationGrants.applicationPermissions.find(
    (applicationPermission) =>
      applicationPermission.applicationUniversalIdentifier ===
      applicationUniversalIdentifier,
  );
