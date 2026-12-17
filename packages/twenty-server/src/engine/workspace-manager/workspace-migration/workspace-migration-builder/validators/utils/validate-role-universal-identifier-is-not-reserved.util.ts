import { msg, t } from '@lingui/core/macro';
import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';

import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

export const validateRoleUniversalIdentifierIsNotReserved = ({
  flatRole,
  buildOptions: {
    workspaceCustomApplicationUniversalIdentifier,
    flatApplicationMaps,
    registeredApplicationGrantRoleUniversalIdentifiers,
  },
}: {
  flatRole: Pick<
    UniversalFlatRole,
    'universalIdentifier' | 'applicationUniversalIdentifier'
  >;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    | 'workspaceCustomApplicationUniversalIdentifier'
    | 'flatApplicationMaps'
    | 'registeredApplicationGrantRoleUniversalIdentifiers'
  >;
}): FlatEntityValidationError[] => {
  if (
    flatRole.applicationUniversalIdentifier ===
    workspaceCustomApplicationUniversalIdentifier
  ) {
    return [];
  }

  const reservedUniversalIdentifiers = [
    getPrincipalBaseAccessRoleUniversalIdentifier({
      principal: { type: 'apiKeys' },
    }),
    getApplicationGrantRoleUniversalIdentifier({
      grantedApplicationUniversalIdentifier:
        flatRole.applicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
    }),
    ...Object.keys(flatApplicationMaps.byId).map((applicationId) =>
      getPrincipalBaseAccessRoleUniversalIdentifier({
        principal: { type: 'application', applicationId },
      }),
    ),
  ];

  const isReserved =
    reservedUniversalIdentifiers.includes(flatRole.universalIdentifier) ||
    (registeredApplicationGrantRoleUniversalIdentifiers?.has(
      flatRole.universalIdentifier,
    ) ??
      false);

  if (!isReserved) {
    return [];
  }

  return [
    {
      code: PermissionsExceptionCode.ROLE_UNIVERSAL_IDENTIFIER_RESERVED,
      message: t`This role identifier is reserved for the workspace`,
      userFriendlyMessage: msg`This role identifier is reserved for the workspace.`,
    },
  ];
};
