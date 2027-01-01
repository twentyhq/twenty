import {
  type ApplicationPermissionGrant,
  getRoleApplicationUniversalIdentifier,
  resolveApplicationPermissionGrant,
} from 'twenty-shared/application';

import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';

export const fromApplicationPermissionGrantToUniversalFlatRoleApplication = ({
  applicationPermissionGrant,
  roleUniversalIdentifier,
  applicationUniversalIdentifier,
  now,
}: {
  applicationPermissionGrant: ApplicationPermissionGrant;
  roleUniversalIdentifier: string;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatRoleApplication => {
  const {
    applicationUniversalIdentifier: authorizedApplicationUniversalIdentifier,
    canAccessApplication,
    canAccessAllPermissionFlags,
  } = resolveApplicationPermissionGrant(applicationPermissionGrant);

  return {
    universalIdentifier: getRoleApplicationUniversalIdentifier({
      applicationUniversalIdentifier,
      roleUniversalIdentifier,
      authorizedApplicationUniversalIdentifier,
    }),
    applicationUniversalIdentifier,
    roleUniversalIdentifier,
    authorizedApplicationUniversalIdentifier,
    canAccessApplication,
    canAccessAllPermissionFlags,
    createdAt: now,
    updatedAt: now,
  };
};
