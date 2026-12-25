import { Command } from 'nest-commander';
import { STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { type StoredWorkflowStep } from 'src/database/commands/upgrade-version-command/2-56/utils/step-agent-inline-config.type';
import { rewriteJsonbRowsWithCompareAndSet } from 'src/database/commands/upgrade-version-command/2-56/utils/rewrite-jsonb-rows-with-compare-and-set.util';
import { rewriteLegacyAiRunScopesInWorkflowSteps } from 'src/database/commands/upgrade-version-command/2-76/utils/rewrite-legacy-ai-run-scopes-in-workflow-steps.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { findFlatEntityByUniversalIdentifier } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-universal-identifier.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const AI_AGENT_STEPS_WITH_SCOPE_CLAUSE = `steps @> '[{"type":"AI_AGENT"}]' AND jsonb_path_exists(steps, '$[*].settings.input.scope')`;

@RegisteredWorkspaceCommand('2.76.0', 1798124573587)
@Command({
  name: 'upgrade:2-76:rewrite-legacy-ai-run-scopes',
  description:
    'Rewrite the permissions of AI workflow steps into the recordsPermissions shape',
})
export class RewriteLegacyAiRunScopesCommand extends ProvisionedWorkspaceCommandRunner {
  constructor(
    protected readonly workspaceIteratorService: WorkspaceIteratorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {
    super(workspaceIteratorService);
  }

  override async runOnWorkspace({
    workspaceId,
    options,
    dataSource,
  }: RunOnWorkspaceArgs): Promise<void> {
    if (!isDefined(dataSource)) {
      this.logger.warn(
        `No data source for workspace ${workspaceId}, skipping AI run scopes`,
      );

      return;
    }

    const isDryRun = options.dryRun ?? false;
    const mapRow = ({ value }: { value: StoredWorkflowStep[] }) => {
      const { steps, hasChanged } =
        rewriteLegacyAiRunScopesInWorkflowSteps(value);

      return { value: steps, hasChanged };
    };

    const coreWorkflowVersionCount = await rewriteJsonbRowsWithCompareAndSet({
      dataSource,
      isDryRun,
      tableName: 'core."workflowVersion"',
      columnName: 'steps',
      whereClause: `"workspaceId" = $1 AND ${AI_AGENT_STEPS_WITH_SCOPE_CLAUSE}`,
      whereParameters: [workspaceId],
      mapRow,
    });

    const workflowVersionTable = await this.findWorkflowVersionTable({
      dataSource,
      workspaceId,
    });
    const workflowVersionCount = isDefined(workflowVersionTable)
      ? await rewriteJsonbRowsWithCompareAndSet({
          dataSource,
          isDryRun,
          tableName: workflowVersionTable,
          columnName: 'steps',
          whereClause: AI_AGENT_STEPS_WITH_SCOPE_CLAUSE,
          whereParameters: [],
          mapRow,
        })
      : 0;

    if (!isDryRun && coreWorkflowVersionCount > 0) {
      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatWorkflowVersionMaps',
      ]);
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: rewrote the AI run scopes of ${coreWorkflowVersionCount} core workflow version(s) and ${workflowVersionCount} workflow version(s)`,
    );
  }

  private async findWorkflowVersionTable({
    dataSource,
    workspaceId,
  }: {
    dataSource: DataSource;
    workspaceId: string;
  }): Promise<string | null> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    if (
      !isDefined(
        findFlatEntityByUniversalIdentifier({
          flatEntityMaps: flatObjectMetadataMaps,
          universalIdentifier:
            STANDARD_OBJECT_UNIVERSAL_IDENTIFIERS.workflowVersion,
        }),
      )
    ) {
      return null;
    }

    const tableName = `${escapeIdentifier(getWorkspaceSchemaName(workspaceId))}."workflowVersion"`;
    const [table]: { name: string | null }[] = await dataSource.query(
      'SELECT to_regclass($1) AS name',
      [tableName],
    );

    return isDefined(table?.name) ? tableName : null;
  }
}
