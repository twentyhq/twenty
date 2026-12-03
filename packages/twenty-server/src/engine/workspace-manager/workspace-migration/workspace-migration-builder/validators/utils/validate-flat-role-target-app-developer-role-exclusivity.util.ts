import { msg, t } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/app-developer-role-universal-identifier.constant';
import { RoleTargetExceptionCode } from 'src/engine/metadata-modules/role/exceptions/role-target.exception';
import { type MetadataUniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/metadata-universal-flat-entity-maps.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

type ValidateFlatRoleTargetAppDeveloperRoleExclusivityArgs = {
  flatRole: Pick<UniversalFlatRole, 'universalIdentifier' | 'label'>;
  flatRoleTarget: Pick<
    UniversalFlatRoleTarget,
    'agentUniversalIdentifier' | 'targetApplicationUniversalIdentifier'
  >;
  flatRoleMaps: Pick<
    MetadataUniversalFlatEntityMaps<'role'>,
    'byUniversalIdentifier'
  >;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    | 'isSystemBuild'
    | 'applicationUniversalIdentifier'
    | 'workspaceCustomApplicationUniversalIdentifier'
  >;
};

export const validateFlatRoleTargetAppDeveloperRoleExclusivity = ({
  flatRole,
  flatRoleTarget,
  flatRoleMaps,
  buildOptions: {
    isSystemBuild,
    applicationUniversalIdentifier,
    workspaceCustomApplicationUniversalIdentifier,
  },
}: ValidateFlatRoleTargetAppDeveloperRoleExclusivityArgs): FlatEntityValidationError[] => {
  const appDeveloperFlatRole =
    flatRoleMaps.byUniversalIdentifier[APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER];

  if (
    isSystemBuild ||
    !isDefined(appDeveloperFlatRole) ||
    appDeveloperFlatRole.isEditable ||
    appDeveloperFlatRole.applicationUniversalIdentifier !==
      workspaceCustomApplicationUniversalIdentifier ||
    isDefined(flatRoleTarget.targetApplicationUniversalIdentifier)
  ) {
    return [];
  }

  if (isDefined(flatRoleTarget.agentUniversalIdentifier)) {
    if (
      applicationUniversalIdentifier !==
      workspaceCustomApplicationUniversalIdentifier
    ) {
      return [];
    }

    return [
      {
        code: RoleTargetExceptionCode.ROLE_CANNOT_BE_ASSIGNED_TO_ENTITY,
        message: t`Roles cannot be assigned to agents in a developer workspace`,
        userFriendlyMessage: msg`Roles cannot be assigned to agents in a developer workspace`,
      },
    ];
  }

  if (
    flatRole.universalIdentifier === APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER
  ) {
    return [];
  }

  const roleLabel = flatRole.label;

  return [
    {
      code: RoleTargetExceptionCode.ROLE_CANNOT_BE_ASSIGNED_TO_ENTITY,
      message: t`Role "${roleLabel}" cannot be assigned: a developer workspace only assigns the App developer role`,
      userFriendlyMessage: msg`Only the App developer role can be assigned in a developer workspace`,
    },
  ];
};
