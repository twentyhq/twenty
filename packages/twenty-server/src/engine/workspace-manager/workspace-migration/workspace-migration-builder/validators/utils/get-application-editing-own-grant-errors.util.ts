import { msg } from '@lingui/core/macro';

import { isDefined } from 'twenty-shared/utils';

import { findGrantedApplicationUniversalIdentifier } from 'src/engine/metadata-modules/flat-role-target/utils/find-granted-application-universal-identifier.util';
import {
  PermissionsExceptionCode,
  PermissionsExceptionMessage,
} from 'src/engine/permissions/permissions.exception';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type FlatEntityValidationError } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/builders/types/failed-flat-entity-validation.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';
import { getActingApplicationUniversalIdentifiers } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/utils/get-acting-application-universal-identifiers.util';

// Invariant: an application may never edit its own grant, whatever role flag it holds.
export const getApplicationEditingOwnGrantErrors = ({
  flatRole,
  flatRoleTargetMaps,
  buildOptions: { isSystemBuild, authContext, flatApplicationMaps },
}: {
  flatRole: Pick<UniversalFlatRole, 'roleTargetUniversalIdentifiers'>;
  flatRoleTargetMaps: UniversalFlatEntityMaps<UniversalFlatRoleTarget>;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    'isSystemBuild' | 'authContext' | 'flatApplicationMaps'
  >;
}): FlatEntityValidationError[] => {
  if (isSystemBuild || !isDefined(authContext)) {
    return [];
  }

  const grantedApplicationUniversalIdentifier =
    findGrantedApplicationUniversalIdentifier({ flatRole, flatRoleTargetMaps });

  if (!isDefined(grantedApplicationUniversalIdentifier)) {
    return [];
  }

  const isActingAsGrantedApplication = getActingApplicationUniversalIdentifiers({
    authContext,
    flatApplicationMaps,
  }).includes(grantedApplicationUniversalIdentifier);

  if (!isActingAsGrantedApplication) {
    return [];
  }

  return [
    {
      code: PermissionsExceptionCode.PERMISSION_DENIED,
      message: PermissionsExceptionMessage.PERMISSION_DENIED,
      userFriendlyMessage: msg`An app can't change its own access. Do it from the app's settings.`,
    },
  ];
};
