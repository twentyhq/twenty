import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import {
  CoreWorkflowFilterFieldKey,
  CoreWorkflowFilterLogicalOperator,
  CoreWorkflowFilterOperand,
} from 'src/engine/core-modules/workflow/dtos/core-workflow-filter.input';
import {
  CoreWorkflowOrderByDirection,
  CoreWorkflowOrderByField,
} from 'src/engine/core-modules/workflow/dtos/core-workflows.input';
import { WorkflowStatus } from 'src/engine/core-modules/workflow/enums/workflow-status.enum';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_AUTH_PRINCIPALS } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-auth-principals.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { CoreWorkflowListService } from 'src/engine/core-modules/workflow/services/core-workflow-list.service';

const DEFAULT_LIST_WORKFLOWS_LIMIT = 50;

const listWorkflowsSchema = z.strictObject({
  status: z
    .nativeEnum(WorkflowStatus)
    .optional()
    .describe('Filter by status (DRAFT, ACTIVE, DEACTIVATED)'),
  limit: z
    .number()
    .int()
    .min(1)
    .max(100)
    .optional()
    .default(DEFAULT_LIST_WORKFLOWS_LIMIT),
  after: z
    .string()
    .optional()
    .describe(
      'Cursor returned as endCursor by a previous call, to fetch the next page',
    ),
});

@DefineTool({
  name: 'list_workflows',
  category: ToolCategory.WORKFLOW,
  accessPolicy: {
    authPrincipals: WORKFLOW_TOOL_AUTH_PRINCIPALS,
    requiredPermissionFlags: [ItemPermissionFlag.WORKFLOW_READ],
    acceptsPermissionOnOneItem: true,
  },
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description:
    'List all workflows in the workspace. Supports filtering by status and cursor pagination. Returns core workflow IDs (coreWorkflowId), which every other workflow tool expects. Use get_workflow to read the graph and versions of a workflow.',
})
export class ListWorkflowsTool extends WorkflowBaseTool<
  typeof listWorkflowsSchema
> {
  readonly inputSchema = listWorkflowsSchema;

  constructor(
    private readonly coreWorkflowListService: CoreWorkflowListService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<typeof listWorkflowsSchema>): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    try {
      const { edges, pageInfo, totalCount } =
        await this.coreWorkflowListService.findManyByWorkspaceId({
          workspaceId: context.workspaceId,
          callerApplication: undefined,
          first: parameters.limit ?? DEFAULT_LIST_WORKFLOWS_LIMIT,
          after: parameters.after,
          orderBy: CoreWorkflowOrderByField.UPDATED_AT,
          orderByDirection: CoreWorkflowOrderByDirection.DESC,
          filter: isDefined(parameters.status)
            ? {
                logicalOperator: CoreWorkflowFilterLogicalOperator.AND,
                rules: [
                  {
                    fieldKey: CoreWorkflowFilterFieldKey.STATUSES,
                    operand: CoreWorkflowFilterOperand.CONTAINS,
                    value: JSON.stringify([parameters.status]),
                  },
                ],
              }
            : undefined,
        });

      return {
        success: true,
        message: `Found ${edges.length} workflows`,
        result: {
          workflows: edges.map(({ node }) => ({
            coreWorkflowId: node.id,
            name: node.name,
            statuses: node.statuses,
            createdAt: node.createdAt,
            updatedAt: node.updatedAt,
          })),
          totalCount,
          endCursor: pageInfo.endCursor,
          hasNextPage: pageInfo.hasNextPage,
        },
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      return {
        success: false,
        error: errorMessage,
        message: `Failed to list workflows: ${errorMessage}`,
      };
    }
  }
}
