import { getApplicationGrantRoleUniversalIdentifier } from 'twenty-shared/application';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { isApplicationGrantRoleApprovalRequired } from 'src/engine/core-modules/application/application-grant-role/utils/is-application-grant-role-approval-required.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type UniversalFlatRole } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role.type';
import {
  type WorkspaceMigrationBuilderOptions,
  type WorkspaceMigrationValidationBuildOptions,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration-builder-options.type';

// A confined marketplace app's grant, edited by the workspace custom app. LOCAL apps and
// twenty-standard are left out: their grant mirrors their request on every sync.
export const findEditableGrantRoleApplication = ({
  flatRole,
  buildOptions,
}: {
  flatRole: Pick<
    UniversalFlatRole,
    | 'universalIdentifier'
    | 'applicationUniversalIdentifier'
    | 'canBeAssignedToApplications'
  >;
  buildOptions: Pick<
    WorkspaceMigrationBuilderOptions,
    'isSystemBuild' | 'applicationUniversalIdentifier'
  > &
    Partial<
      Pick<
        WorkspaceMigrationValidationBuildOptions,
        | 'workspaceCustomApplicationUniversalIdentifier'
        | 'flatApplicationMaps'
        | 'featureFlagsMap'
      >
    >;
}): FlatApplication | undefined => {
  const {
    workspaceCustomApplicationUniversalIdentifier,
    flatApplicationMaps,
    featureFlagsMap,
  } = buildOptions;

  if (
    featureFlagsMap?.[FeatureFlagKey.IS_APPLICATION_GRANT_EDIT_ENABLED] !==
      true ||
    buildOptions.isSystemBuild ||
    !isDefined(workspaceCustomApplicationUniversalIdentifier) ||
    !isDefined(flatApplicationMaps) ||
    buildOptions.applicationUniversalIdentifier !==
      workspaceCustomApplicationUniversalIdentifier ||
    flatRole.applicationUniversalIdentifier !==
      workspaceCustomApplicationUniversalIdentifier ||
    !flatRole.canBeAssignedToApplications
  ) {
    return undefined;
  }

  return Object.values(flatApplicationMaps.byId)
    .filter(isDefined)
    .find(
      (flatApplication) =>
        !isDefined(flatApplication.deletedAt) &&
        getApplicationGrantRoleUniversalIdentifier({
          grantedApplicationUniversalIdentifier:
            flatApplication.universalIdentifier,
          workspaceCustomApplicationUniversalIdentifier,
        }) === flatRole.universalIdentifier &&
        isApplicationGrantRoleApprovalRequired({
          flatApplication,
          workspaceCustomApplicationUniversalIdentifier,
        }),
    );
};
