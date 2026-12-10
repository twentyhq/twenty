import { isString } from '@sniptt/guards';
import { Command } from 'nest-commander';
import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

import { ProvisionedWorkspaceCommandRunner } from 'src/database/commands/command-runners/provisioned-workspace.command-runner';
import { WorkspaceIteratorService } from 'src/database/commands/command-runners/workspace-iterator.service';
import { type RunOnWorkspaceArgs } from 'src/database/commands/command-runners/workspace.command-runner';
import { convertMixedHtmlDocumentBlocksToHtmlSnippets } from 'src/database/commands/upgrade-version-command/2-72/utils/convert-mixed-html-document-blocks-to-html-snippets.util';
import { RegisteredWorkspaceCommand } from 'src/engine/core-modules/upgrade/decorators/registered-workspace-command.decorator';
import { getWorkspaceSchemaName } from 'src/engine/workspace-datasource/utils/get-workspace-schema-name.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type WorkflowStep = {
  type?: string;
  settings?: { input?: { body?: unknown } };
};

const EMAIL_STEP_TYPES = ['SEND_EMAIL', 'DRAFT_EMAIL'];

const MAY_HOLD_HTML_DOCUMENT = `jsonb_typeof(steps) = 'array' AND steps::text LIKE '%htmlDocument%'`;

const convertWorkflowSteps = (
  steps: WorkflowStep[],
): WorkflowStep[] | undefined => {
  let hasChanged = false;

  const convertedSteps = steps.map((step) => {
    const body = step.settings?.input?.body;

    if (!EMAIL_STEP_TYPES.includes(step.type ?? '') || !isString(body)) {
      return step;
    }

    const convertedBody = convertMixedHtmlDocumentBlocksToHtmlSnippets(body);

    if (!isDefined(convertedBody)) {
      return step;
    }

    hasChanged = true;

    return {
      ...step,
      settings: {
        ...step.settings,
        input: { ...step.settings?.input, body: convertedBody },
      },
    };
  });

  return hasChanged ? convertedSteps : undefined;
};

@RegisteredWorkspaceCommand('2.72.0', 1796916845689)
@Command({
  name: 'upgrade:2-72:convert-mixed-html-document-blocks-to-html-snippets',
  description:
    'Turn htmlDocument blocks stored next to other blocks into html snippets, so only a lone htmlDocument means HTML mode',
})
export class ConvertMixedHtmlDocumentBlocksToHtmlSnippetsCommand extends ProvisionedWorkspaceCommandRunner {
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
      this.logger.log(`No data source for workspace ${workspaceId}, skipping`);

      return;
    }

    const schemaName = getWorkspaceSchemaName(workspaceId);
    const workspaceWorkflowVersionTable = `"${schemaName}"."workflowVersion"`;
    const messageCampaignTable = `"${schemaName}"."messageCampaign"`;

    const [{ hasWorkspaceWorkflowVersionTable, hasMessageCampaignTable }] =
      await dataSource.query(
        `SELECT to_regclass($1) IS NOT NULL AS "hasWorkspaceWorkflowVersionTable",
          to_regclass($2) IS NOT NULL AS "hasMessageCampaignTable"`,
        [workspaceWorkflowVersionTable, messageCampaignTable],
      );

    const convertedWorkflowVersionCount =
      (await this.convertWorkflowVersions({
        dataSource,
        table: 'core."workflowVersion"',
        where: `"workspaceId" = $1 AND ${MAY_HOLD_HTML_DOCUMENT}`,
        parameters: [workspaceId],
        isDryRun: options.dryRun ?? false,
      })) +
      (hasWorkspaceWorkflowVersionTable
        ? await this.convertWorkflowVersions({
            dataSource,
            table: workspaceWorkflowVersionTable,
            where: MAY_HOLD_HTML_DOCUMENT,
            parameters: [],
            isDryRun: options.dryRun ?? false,
          })
        : 0);

    const convertedCampaignCount = hasMessageCampaignTable
      ? await this.convertCampaigns({
          dataSource,
          table: messageCampaignTable,
          isDryRun: options.dryRun ?? false,
        })
      : 0;

    if (convertedWorkflowVersionCount + convertedCampaignCount === 0) {
      return;
    }

    this.logger.log(
      `${options.dryRun ? '[DRY RUN] Would convert' : 'Converted'} mixed htmlDocument blocks in ${convertedWorkflowVersionCount} workflow version(s) and ${convertedCampaignCount} campaign(s) for workspace ${workspaceId}`,
    );

    if (!options.dryRun && convertedWorkflowVersionCount > 0) {
      await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
        'flatWorkflowVersionMaps',
      ]);
    }
  }

  private async convertWorkflowVersions({
    dataSource,
    table,
    where,
    parameters,
    isDryRun,
  }: {
    dataSource: DataSource;
    table: string;
    where: string;
    parameters: string[];
    isDryRun: boolean;
  }): Promise<number> {
    const rows: { id: string; steps: WorkflowStep[] }[] =
      await dataSource.query(
        `SELECT id, steps FROM ${table} WHERE ${where}`,
        parameters,
      );

    let convertedCount = 0;

    for (const { id, steps } of rows) {
      const convertedSteps = convertWorkflowSteps(steps);

      if (!isDefined(convertedSteps)) {
        continue;
      }

      convertedCount++;

      if (!isDryRun) {
        await dataSource.query(`UPDATE ${table} SET steps = $1 WHERE id = $2`, [
          JSON.stringify(convertedSteps),
          id,
        ]);
      }
    }

    return convertedCount;
  }

  private async convertCampaigns({
    dataSource,
    table,
    isDryRun,
  }: {
    dataSource: DataSource;
    table: string;
    isDryRun: boolean;
  }): Promise<number> {
    const rows: { id: string; bodyTemplate: string }[] = await dataSource.query(
      `SELECT id, "bodyTemplate" FROM ${table} WHERE "bodyTemplate" LIKE '%htmlDocument%'`,
    );

    let convertedCount = 0;

    for (const { id, bodyTemplate } of rows) {
      const convertedBody =
        convertMixedHtmlDocumentBlocksToHtmlSnippets(bodyTemplate);

      if (!isDefined(convertedBody)) {
        continue;
      }

      convertedCount++;

      if (!isDryRun) {
        await dataSource.query(
          `UPDATE ${table} SET "bodyTemplate" = $1 WHERE id = $2`,
          [convertedBody, id],
        );
      }
    }

    return convertedCount;
  }
}
