import { type FlatRoleApplicationMaps } from 'src/engine/metadata-modules/flat-role-application/types/flat-role-application-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { findFlatRoleApplicationPermission } from 'src/engine/metadata-modules/flat-role/utils/find-flat-role-application-permission.util';
import { isApplicationAuthorizedByRoleAccess } from 'src/engine/permissions/role/utils/is-application-authorized-by-role-access.util';

export const isApplicationAuthorizedToFlatRole = ({
  flatRole,
  applicationUniversalIdentifier,
  flatRoleApplicationMaps,
}: {
  flatRole: Pick<FlatRole, 'canAccessAllApplications' | 'roleApplicationIds'>;
  applicationUniversalIdentifier: string;
  flatRoleApplicationMaps: FlatRoleApplicationMaps;
}): boolean =>
  isApplicationAuthorizedByRoleAccess({
    roleAccess: {
      canAccessAllApplications: flatRole.canAccessAllApplications,
      findApplicationPermission: (applicationUniversalIdentifierToFind) =>
        findFlatRoleApplicationPermission({
          flatRole,
          applicationUniversalIdentifier: applicationUniversalIdentifierToFind,
          flatRoleApplicationMaps,
        }),
    },
    applicationUniversalIdentifier,
  });
