import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';

import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { BackfillWorkflowRunAsCommand } from 'src/database/commands/upgrade-version-command/2-76/2-76-workspace-command-1798051963137-backfill-workflow-run-as.command';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';

// Servers of 2.75 kept creating workflows without runAs while 2.76 was rolling out
@RegisteredWorkspaceCommand('2.77.0', 1798200000000)
@Command({
  name: 'upgrade:2-77:fill-missing-run-identities',
  description:
    'Store who the remaining workflows and the unfinished runs already act as',
})
export class FillMissingRunIdentitiesCommand extends BackfillWorkflowRunAsCommand {
  override async runOnWorkspace(args: RunOnWorkspaceArgs): Promise<void> {
    await super.runOnWorkspace(args);

    const { workspaceId, options, dataSource } = args;

    if (options.dryRun || !isDefined(dataSource)) {
      return;
    }

    const workflowRunTable = `"${getWorkspaceSchemaName(workspaceId)}"."workflowRun"`;

    const [{ workflowRunTableExists }] = await dataSource.query(
      `SELECT to_regclass($1) IS NOT NULL AS "workflowRunTableExists"`,
      [workflowRunTable],
    );

    // A workspace without a schema has no runs
    if (workflowRunTableExists !== true) {
      return;
    }

    const [, filledRunCount] = await dataSource.query(
      `UPDATE ${workflowRunTable} AS "workflowRun"
       SET state = jsonb_set("workflowRun".state, '{identity}', jsonb_build_object(
         'authority', CASE
           WHEN "workflowRun"."createdBySource" = 'MANUAL'
             AND "workflowRun"."createdByWorkspaceMemberId" IS NOT NULL
           THEN jsonb_build_object(
             'type', 'workspaceMember',
             'workspaceMemberId', "workflowRun"."createdByWorkspaceMemberId"
           )
           ELSE "workflow"."runAs"->'authority'
         END,
         'limits', '[]'::jsonb
       ))
       FROM core."workflow" AS "workflow"
       WHERE "workflow".id = "workflowRun"."coreWorkflowId"
         AND "workflow"."runAs" IS NOT NULL
         AND "workflowRun".status IN ('ENQUEUED', 'RUNNING', 'STOPPING')
         AND "workflowRun".state->'identity' IS NULL`,
    );

    this.logger.log(
      `Workspace ${workspaceId}: stored who ${filledRunCount} unfinished run(s) act as`,
    );
  }
}
