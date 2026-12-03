import { msg, t } from '@lingui/core/macro';

import { APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER } from 'src/engine/metadata-modules/role/constants/app-developer-role-universal-identifier.constant';
import { PermissionsExceptionCode } from 'src/engine/permissions/permissions.exception';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationBuilderOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

export const validateRoleUniversalIdentifierIsNotReserved = ({
  flatRole,
  buildOptions,
}: {
  flatRole: Pick<UniversalFlatRole, 'universalIdentifier'>;
  buildOptions: Pick<WorkspaceMigrationBuilderOptions, 'isSystemBuild'>;
}): FlatEntityValidationError[] => {
  if (
    buildOptions.isSystemBuild ||
    flatRole.universalIdentifier !== APP_DEVELOPER_ROLE_UNIVERSAL_IDENTIFIER
  ) {
    return [];
  }

  return [
    {
      code: PermissionsExceptionCode.INVALID_ARG,
      message: t`Role universal identifier is reserved for the App developer role`,
      userFriendlyMessage: msg`This role identifier is reserved.`,
    },
  ];
};
