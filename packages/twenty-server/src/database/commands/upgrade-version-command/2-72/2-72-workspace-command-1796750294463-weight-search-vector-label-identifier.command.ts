import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { buildSearchVectorLabelWeightBackfillOperations } from 'src/database/commands/upgrade-version-command/2-72/utils/build-search-vector-label-weight-backfill-operations.util';
import { groupSearchVectorLabelWeightBackfillOperationsByTransaction } from 'src/database/commands/upgrade-version-command/2-72/utils/group-search-vector-label-weight-backfill-operations-by-transaction.util';
import { readSearchVectorTableStateByTableName } from 'src/database/commands/upgrade-version-command/2-72/utils/read-search-vector-table-state-by-table-name.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { TWENTY_STANDARD_APPLICATION } from 'src/engine/workspace-manager/twenty-standard-application/constants/twenty-standard-applications';
import { WorkspaceMigrationRunnerService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/workspace-migration-runner.service';

@RegisteredWorkspaceCommand('2.72.0', 1796750294463)
@Command({
  name: 'upgrade:2-72:weight-search-vector-label-identifier',
  description:
    'Rebuild the searchVector of every object whose label identifier is a search field, so its lexemes carry weight A. Tables above an estimated row count are rebuilt in their own transaction; columns already weighted are skipped. Idempotent.',
})
export class WeightSearchVectorLabelIdentifierCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationRunnerService: WorkspaceMigrationRunnerService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    dataSource,
    options,
  }: RunOnWorkspaceArgs): Promise<void> {
    const {
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatSearchFieldMetadataMaps,
    } = await this.workspaceCacheService.getOrRecompute(workspaceId, [
      'flatObjectMetadataMaps',
      'flatFieldMetadataMaps',
      'flatSearchFieldMetadataMaps',
    ]);

    const operations = buildSearchVectorLabelWeightBackfillOperations({
      flatObjectMetadataMaps,
      flatFieldMetadataMaps,
      flatSearchFieldMetadataMaps,
    });

    if (operations.length === 0) {
      return;
    }

    if (!isDefined(dataSource)) {
      throw new Error(
        `No data source for workspace ${workspaceId}, cannot weight its searchVector columns`,
      );
    }

    const searchVectorTableStateByTableName =
      await readSearchVectorTableStateByTableName({
        dataSource,
        schemaName: getWorkspaceSchemaName(workspaceId),
        tableNames: operations.map(({ tableName }) => tableName),
      });

    const transactions =
      groupSearchVectorLabelWeightBackfillOperationsByTransaction({
        operations,
        searchVectorTableStateByTableName,
      });

    if (transactions.length === 0) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: weighting the label identifier in ${transactions.flat().length} searchVector column(s) over ${transactions.length} transaction(s)`,
    );

    if (options.dryRun) {
      return;
    }

    for (const actions of transactions) {
      await this.workspaceMigrationRunnerService.run({
        shouldDeferActions: false,
        workspaceMigration: {
          applicationUniversalIdentifier:
            TWENTY_STANDARD_APPLICATION.universalIdentifier,
          actions,
        },
        workspaceId,
      });
    }
  }
}
