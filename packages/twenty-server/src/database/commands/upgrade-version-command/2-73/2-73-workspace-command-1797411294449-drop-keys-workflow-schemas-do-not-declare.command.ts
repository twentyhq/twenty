import { Command } from 'nest-commander';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import {
  workflowActionSchema,
  workflowTriggerSchema,
} from 'twenty-shared/workflow';
import { z } from 'zod';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import {
  rewriteJsonbRowsWithCompareAndSet,
  type StoredJsonbRow,
} from 'src/database/commands/upgrade-version-command/2-56/utils/rewrite-jsonb-rows-with-compare-and-set.util';
import { dropKeysTheSchemaDoesNotDeclare } from 'src/database/commands/upgrade-version-command/2-73/utils/drop-keys-the-schema-does-not-declare.util';
import { rewriteWorkflowRunFlowsWithCompareAndSet } from 'src/database/commands/upgrade-version-command/2-73/utils/rewrite-workflow-run-flows-with-compare-and-set.util';
import { toSchemaRefusingUndeclaredKeys } from 'src/database/commands/upgrade-version-command/2-73/utils/to-schema-refusing-undeclared-keys.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { computeObjectTargetTable } from 'src/engine/utils/compute-object-target-table.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { escapeIdentifier } from 'src/engine/workspace-manager/workspace-migration/utils/remove-sql-injection.util';

const STEPS_SCHEMA = toSchemaRefusingUndeclaredKeys(
  z.array(workflowActionSchema),
);
const TRIGGERS_SCHEMA = toSchemaRefusingUndeclaredKeys(
  z.array(workflowTriggerSchema),
);
const RUN_FLOW_SCHEMA = toSchemaRefusingUndeclaredKeys(
  z.object({
    trigger: workflowTriggerSchema,
    steps: z.array(workflowActionSchema),
  }),
);

@RegisteredWorkspaceCommand('2.73.0', 1797411294449)
@Command({
  name: 'upgrade:2-73:drop-keys-workflow-schemas-do-not-declare',
  description:
    'Remove keys the workflow step and trigger schemas do not declare, such as __typename, from versions and runs, before those schemas start refusing them',
})
export class DropKeysWorkflowSchemasDoNotDeclareCommand extends ProvisionedWorkspaceCommandRunner {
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
        `No data source for workspace ${workspaceId}, skipping workflow key cleanup`,
      );

      return;
    }

    const isDryRun = options.dryRun ?? false;

    // Runs are logged as a count only: each one repeats its version's steps
    const dropKeys =
      ({ schema, label }: { schema: z.core.$ZodType; label?: string }) =>
      ({ id, value }: StoredJsonbRow<unknown>) => {
        const result = dropKeysTheSchemaDoesNotDeclare({ value, schema });
        const hasChanged = result.droppedKeyPaths.length > 0;

        if (hasChanged && isDefined(label)) {
          this.logger.log(
            `Workspace ${workspaceId}: ${label} ${id} drops ${result.droppedKeyPaths.join(', ')}`,
          );

          if (!z.safeParse(schema, result.value).success) {
            this.logger.warn(
              `Workspace ${workspaceId}: ${label} ${id} still does not match its schema once undeclared keys are dropped`,
            );
          }
        }

        return { value: result.value, hasChanged };
      };

    const versionStepsCount = await rewriteJsonbRowsWithCompareAndSet({
      dataSource,
      isDryRun,
      tableName: 'core."workflowVersion"',
      columnName: 'steps',
      whereClause: `"workspaceId" = $1 AND steps IS NOT NULL`,
      whereParameters: [workspaceId],
      mapRow: dropKeys({ schema: STEPS_SCHEMA, label: 'version steps' }),
    });

    const versionTriggersCount = await rewriteJsonbRowsWithCompareAndSet({
      dataSource,
      isDryRun,
      tableName: 'core."workflowVersion"',
      columnName: 'triggers',
      whereClause: `"workspaceId" = $1 AND triggers IS NOT NULL`,
      whereParameters: [workspaceId],
      mapRow: dropKeys({ schema: TRIGGERS_SCHEMA, label: 'version triggers' }),
    });

    const runCount = await this.dropKeysFromRuns({
      workspaceId,
      isDryRun,
      dataSource,
      mapRow: dropKeys({ schema: RUN_FLOW_SCHEMA }),
    });

    if (versionStepsCount + versionTriggersCount + runCount === 0) {
      return;
    }

    if (!isDryRun && versionStepsCount + versionTriggersCount > 0) {
      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatWorkflowVersionMaps',
      ]);
    }

    this.logger.log(
      `${isDryRun ? '[DRY RUN] ' : ''}Dropped undeclared workflow keys from ${versionStepsCount} version step list(s), ${versionTriggersCount} version trigger list(s) and ${runCount} run(s) for workspace ${workspaceId}`,
    );
  }

  private async dropKeysFromRuns({
    workspaceId,
    isDryRun,
    dataSource,
    mapRow,
  }: {
    workspaceId: string;
    isDryRun: boolean;
    dataSource: NonNullable<RunOnWorkspaceArgs['dataSource']>;
    mapRow: (row: StoredJsonbRow<unknown>) => {
      value: unknown;
      hasChanged: boolean;
    };
  }): Promise<number> {
    const { flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatObjectMetadataMaps',
      ]);

    const workflowRunObject =
      flatObjectMetadataMaps.byUniversalIdentifier[
        STANDARD_OBJECTS.workflowRun.universalIdentifier
      ];

    if (!isDefined(workflowRunObject)) {
      return 0;
    }

    return rewriteWorkflowRunFlowsWithCompareAndSet({
      dataSource,
      isDryRun,
      workflowRunTable: `${escapeIdentifier(getWorkspaceSchemaName(workspaceId))}.${escapeIdentifier(computeObjectTargetTable(workflowRunObject))}`,
      mapFlow: ({ id, flow }) => {
        const { value, hasChanged } = mapRow({ id, value: flow });

        return { flow: value, hasChanged };
      },
    });
  }
}
