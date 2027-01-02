import { TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER } from 'twenty-shared/application';

import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { type WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';

type MigrationArgs = Parameters<
  WorkspaceMigrationValidateBuildAndRunService['validateBuildAndRunWorkspaceMigration']
>[0];

export const runRoleWideAccessMigrationOrThrow = async ({
  workspaceMigrationValidateBuildAndRunService,
  failureMessage,
  ...operations
}: Pick<
  MigrationArgs,
  | 'workspaceId'
  | 'applicationUniversalIdentifier'
  | 'allFlatEntityOperationByMetadataName'
> & {
  workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService;
  failureMessage: string;
}): Promise<void> => {
  const migrationArgs = { ...operations, isSystemBuild: true };
  const result =
    operations.applicationUniversalIdentifier ===
    TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
      ? await workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
          migrationArgs,
        )
      : await workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
          migrationArgs,
        );

  if (result.status === 'fail') {
    throw new WorkspaceMigrationBuilderException(
      result,
      `${failureMessage} for workspace ${operations.workspaceId}`,
    );
  }
};
