import { getRoleApplicationUniversalIdentifier } from 'twenty-shared/application';
import { v7 } from 'uuid';

import { type UniversalFlatRoleApplication } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-application.type';

export const buildUniversalFlatRoleApplicationToCreate = ({
  roleUniversalIdentifier,
  roleOwnerApplicationUniversalIdentifier,
  authorizedApplicationUniversalIdentifier,
  canAccessApplication,
  canAccessAllPermissionFlags,
}: {
  roleUniversalIdentifier: string;
  roleOwnerApplicationUniversalIdentifier: string;
  authorizedApplicationUniversalIdentifier: string;
} & Pick<
  UniversalFlatRoleApplication,
  'canAccessApplication' | 'canAccessAllPermissionFlags'
>): UniversalFlatRoleApplication & { id: string } => {
  const now = new Date().toISOString();

  return {
    id: v7(),
    universalIdentifier: getRoleApplicationUniversalIdentifier({
      applicationUniversalIdentifier: roleOwnerApplicationUniversalIdentifier,
      roleUniversalIdentifier,
      authorizedApplicationUniversalIdentifier,
    }),
    applicationUniversalIdentifier: roleOwnerApplicationUniversalIdentifier,
    roleUniversalIdentifier,
    authorizedApplicationUniversalIdentifier,
    canAccessApplication,
    canAccessAllPermissionFlags,
    createdAt: now,
    updatedAt: now,
  };
};
