import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isApplicationGrantRoleApprovalRequired } from 'src/engine/core-modules/application/application-grant-role/utils/is-application-grant-role-approval-required.util';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { isOAuthOnlyApplication } from 'src/engine/core-modules/application/utils/is-oauth-only-application.util';
import { type FeatureFlagMap } from 'src/engine/core-modules/feature-flag/interfaces/feature-flag-map.interface';
import { findGrantedApplicationUniversalIdentifier } from 'src/engine/metadata-modules/flat-role-target/utils/find-granted-application-universal-identifier.util';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

export const findEditableApplicationGrant = ({
  flatRole,
  flatRoleMaps,
  flatRoleTargetMaps,
  featureFlagsMap,
  buildOptions: {
    isSystemBuild,
    flatApplicationMaps,
    workspaceCustomApplicationUniversalIdentifier,
  },
}: {
  flatRole: Pick<UniversalFlatRole, 'roleTargetUniversalIdentifiers'>;
  flatRoleMaps: UniversalFlatEntityMaps<UniversalFlatRole>;
  flatRoleTargetMaps: UniversalFlatEntityMaps<UniversalFlatRoleTarget>;
  featureFlagsMap: FeatureFlagMap;
  buildOptions: Pick<
    WorkspaceMigrationValidationBuildOptions,
    | 'isSystemBuild'
    | 'flatApplicationMaps'
    | 'workspaceCustomApplicationUniversalIdentifier'
  >;
}): { requestedFlatRole: UniversalFlatRole | undefined } | undefined => {
  if (
    isSystemBuild ||
    !featureFlagsMap[FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED]
  ) {
    return undefined;
  }

  const grantedApplicationUniversalIdentifier =
    findGrantedApplicationUniversalIdentifier({ flatRole, flatRoleTargetMaps });

  const flatApplication = isDefined(grantedApplicationUniversalIdentifier)
    ? findActiveFlatApplicationByUniversalIdentifier(
        flatApplicationMaps,
        grantedApplicationUniversalIdentifier,
      )
    : undefined;

  if (!isDefined(flatApplication)) {
    return undefined;
  }

  const isOAuthClient = isOAuthOnlyApplication(flatApplication);

  if (
    !isOAuthClient &&
    !isApplicationGrantRoleApprovalRequired({
      flatApplication,
      workspaceCustomApplicationUniversalIdentifier,
    })
  ) {
    return undefined;
  }

  // An OAuth client usually requests nothing, so an admin can take everything away
  if (!isDefined(flatApplication.requestedRoleUniversalIdentifier)) {
    return isOAuthClient ? { requestedFlatRole: undefined } : undefined;
  }

  const requestedFlatRole =
    flatRoleMaps.byUniversalIdentifier[
      flatApplication.requestedRoleUniversalIdentifier
    ];

  return isDefined(requestedFlatRole) ? { requestedFlatRole } : undefined;
};
