import { type RoleManifest } from 'twenty-shared/application';

import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';
import { type BaseAccessRolePrincipal } from 'src/engine/permissions/internal/principal-base-access-role/types/principal-base-access-role.type';
import { buildPrincipalBaseAccessRoleManifest } from 'src/engine/permissions/internal/principal-base-access-role/utils/build-principal-base-access-role-manifest.util';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';

export const buildPrincipalBaseAccessUniversalFlatRole = ({
  principal,
  recordsPermissions,
  workspaceCustomApplicationUniversalIdentifier,
  createdAt,
  now,
}: {
  principal: BaseAccessRolePrincipal;
  recordsPermissions: RoleManifest['recordsPermissions'];
  workspaceCustomApplicationUniversalIdentifier: string;
  createdAt: string;
  now: string;
}): UniversalFlatRole => ({
  ...fromRoleManifestToUniversalFlatRole({
    roleManifest: buildPrincipalBaseAccessRoleManifest({
      principal,
      recordsPermissions,
    }),
    applicationUniversalIdentifier:
      workspaceCustomApplicationUniversalIdentifier,
    now,
  }),
  isEditable: false,
  isSystemSideEffect: true,
  createdAt,
});
