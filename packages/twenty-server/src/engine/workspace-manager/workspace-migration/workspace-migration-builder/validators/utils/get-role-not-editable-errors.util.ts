import { msg } from '@lingui/core/macro';

import { isDefined } from 'twenty-shared/utils';

import {
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';
import { getApplicationEditingOwnGrantErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-application-editing-own-grant-errors.util';
import { isAdminRoleChangedByCustomApplication } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/is-admin-role-changed-by-custom-application.util';

export const getRoleNotEditableErrors = ({
  flatRole,
  flatRoleTargetMaps,
  buildOptions,
  isRecordPermissionsChange = false,
  isEditableGrantChange = false,
}: {
  flatRole: UniversalFlatRole;
  // Pass it wherever a grant can be edited; without it the own-grant guard is skipped.
  flatRoleTargetMaps?: UniversalFlatEntityMaps<UniversalFlatRoleTarget>;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    | 'isSystemBuild'
    | 'applicationUniversalIdentifier'
    | 'authContext'
    | 'flatApplicationMaps'
  > &
    Partial<
      Pick<
        WorkspaceMigrationValidationBuildOptions,
        'workspaceCustomApplicationUniversalIdentifier'
      >
    >;
  isRecordPermissionsChange?: boolean;
  isEditableGrantChange?: boolean;
}): FlatEntityValidationError[] => {
  const errors: FlatEntityValidationError[] = [];

  if (isDefined(flatRoleTargetMaps)) {
    errors.push(
      ...getApplicationEditingOwnGrantErrors({
        flatRole,
        flatRoleTargetMaps,
        buildOptions,
      }),
    );
  }

  if (errors.length > 0) {
    return errors;
  }

  if (isEditableGrantChange) {
    return errors;
  }

  if (
    // TODO(@charlesBochet): temporary Admin record permissions exception, remove once the workspace owns Admin's record permissions
    isRecordPermissionsChange &&
    isAdminRoleChangedByCustomApplication({ flatRole, buildOptions })
  ) {
    return errors;
  }

  if (
    !buildOptions.isSystemBuild &&
    (!flatRole.isEditable || flatRole.isSystemSideEffect)
  ) {
    errors.push({
      code: PermissionsExceptionCode.ROLE_NOT_EDITABLE,
      message: PermissionsExceptionMessage.ROLE_NOT_EDITABLE,
      userFriendlyMessage: msg`This role cannot be modified because it is a system role. Only custom roles can be edited.`,
    });
  }

  return errors;
};
