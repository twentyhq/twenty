import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isApplicationGrantRoleApprovalRequired } from 'src/engine/core-modules/application/application-grant-role/utils/is-application-grant-role-approval-required.util';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { type FeatureFlagMap } from 'src/engine/core-modules/feature-flag/interfaces/feature-flag-map.interface';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { type UniversalFlatRoleTarget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-target.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import { type WorkspaceMigrationValidationBuildOptions } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

// Goes from a granted role to its application, then to the role this application requests.
// Finds nothing when flatRole isn't a grant that users can edit.
export const findRequestedFlatRoleOfEditableGrant = ({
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
}): UniversalFlatRole | undefined => {
  if (
    isSystemBuild ||
    !featureFlagsMap[FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED]
  ) {
    return undefined;
  }

  const grantedApplicationUniversalIdentifier =
    flatRole.roleTargetUniversalIdentifiers
      .map(
        (universalIdentifier) =>
          flatRoleTargetMaps.byUniversalIdentifier[universalIdentifier]
            ?.targetApplicationUniversalIdentifier,
      )
      .find(isDefined);

  const flatApplication = isDefined(grantedApplicationUniversalIdentifier)
    ? findActiveFlatApplicationByUniversalIdentifier(
        flatApplicationMaps,
        grantedApplicationUniversalIdentifier,
      )
    : undefined;

  if (
    !isDefined(flatApplication) ||
    !isDefined(flatApplication.requestedRoleUniversalIdentifier) ||
    !isApplicationGrantRoleApprovalRequired({
      flatApplication,
      workspaceCustomApplicationUniversalIdentifier,
    })
  ) {
    return undefined;
  }

  return flatRoleMaps.byUniversalIdentifier[
    flatApplication.requestedRoleUniversalIdentifier
  ];
};
