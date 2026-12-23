import {
  type ApplicationPermissionGrant,
  getRoleApplicationUniversalIdentifier,
} from 'twenty-shared/application';

import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';

export const fromApplicationPermissionGrantToUniversalFlatRoleApplication = ({
  applicationPermissionGrant: {
    applicationUniversalIdentifier: authorizedApplicationUniversalIdentifier,
    canAccessApplication,
    canAccessAllPermissionFlags,
  },
  roleUniversalIdentifier,
  applicationUniversalIdentifier,
  now,
}: {
  applicationPermissionGrant: ApplicationPermissionGrant;
  roleUniversalIdentifier: string;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatRoleApplication => ({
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
});
