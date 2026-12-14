import { msg, t } from '@lingui/core/macro';
import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { getPrincipalBaseAccessRoleUniversalIdentifier } from 'src/engine/permissions/principal-base-access-role/utils/get-principal-base-access-role-universal-identifier.util';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

// The workspace owns the roles at these identifiers: base access roles are resolved by them, grant roles are created at them
export const validateRoleUniversalIdentifierIsNotReserved = ({
  flatRole,
  buildOptions: {
    workspaceCustomApplicationUniversalIdentifier,
    flatApplicationMaps,
  },
}: {
  flatRole: Pick<
    UniversalFlatRole,
    'universalIdentifier' | 'applicationUniversalIdentifier'
  >;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    'workspaceCustomApplicationUniversalIdentifier' | 'flatApplicationMaps'
  >;
}): FlatEntityValidationError[] => {
  if (
    flatRole.applicationUniversalIdentifier ===
    workspaceCustomApplicationUniversalIdentifier
  ) {
    return [];
  }

  const applicationId =
    flatApplicationMaps.idByUniversalIdentifier[
      flatRole.applicationUniversalIdentifier
    ];

  const reservedUniversalIdentifiers = [
    getPrincipalBaseAccessRoleUniversalIdentifier({
      principal: { type: 'apiKeys' },
    }),
    getApplicationGrantRoleUniversalIdentifier({
      grantedApplicationUniversalIdentifier:
        flatRole.applicationUniversalIdentifier,
      workspaceCustomApplicationUniversalIdentifier,
    }),
    ...(isDefined(applicationId)
      ? [
          getPrincipalBaseAccessRoleUniversalIdentifier({
            principal: { type: 'application', applicationId },
          }),
        ]
      : []),
  ];

  if (!reservedUniversalIdentifiers.includes(flatRole.universalIdentifier)) {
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
