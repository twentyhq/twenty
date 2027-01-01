import { type ApplicationPermissionGrant } from 'twenty-shared/application';

import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';

export const fromFlatRoleApplicationToApplicationPermissionGrant = ({
  flatRoleApplication,
}: {
  flatRoleApplication: UniversalFlatRoleApplication;
}): Required<ApplicationPermissionGrant> => ({
  applicationUniversalIdentifier:
    flatRoleApplication.authorizedApplicationUniversalIdentifier,
  canAccessApplication: flatRoleApplication.canAccessApplication,
  canAccessAllPermissionFlags: flatRoleApplication.canAccessAllPermissionFlags,
});
