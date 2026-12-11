import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type FlatLogicFunction } from 'src/engine/metadata-modules/logic-function/types/flat-logic-function.type';
import { ToolCategory } from 'twenty-shared/ai';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WORKFLOW_TOOL_ACCESS_POLICY } from 'src/modules/workflow/workflow-tools/constants/workflow-tool-access-policy.constant';
import { WorkflowBaseTool } from 'src/modules/workflow/workflow-tools/tools/workflow-base.tool';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';

const listLogicFunctionToolsSchema = z.strictObject({});

@DefineTool({
  name: 'list_logic_function_tools',
  category: ToolCategory.WORKFLOW,
  accessPolicy: WORKFLOW_TOOL_ACCESS_POLICY,
  icon: 'IconSettingsAutomation',
  isReadOnly: true,
  description:
    'List all logic functions exposed as workflow actions, which can be added as LOGIC_FUNCTION steps in workflows. Returns their IDs, names, and descriptions.',
})
export class ListLogicFunctionToolsTool extends WorkflowBaseTool<
  typeof listLogicFunctionToolsSchema
> {
  readonly inputSchema = listLogicFunctionToolsSchema;

  constructor(
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {
    super();
  }

  async execute({
    context: toolContext,
  }: ToolExecuteArgs<
    typeof listLogicFunctionToolsSchema
  >): Promise<ToolOutput> {
    const context = this.toWorkflowToolContextOrThrow(toolContext);

    const { flatLogicFunctionMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId: context.workspaceId,
          flatMapsKeys: ['flatLogicFunctionMaps'],
        },
      );

    const workflowActionFunctions = Object.values(
      flatLogicFunctionMaps.byUniversalIdentifier,
    ).filter(
      (logicFunction): logicFunction is FlatLogicFunction =>
        isDefined(logicFunction) &&
        isDefined(logicFunction.workflowActionTriggerSettings) &&
        logicFunction.deletedAt === null,
    );

    return {
      success: true,
      message: `Found ${workflowActionFunctions.length} logic functions`,
      result: {
        logicFunctions: workflowActionFunctions.map((logicFunction) => ({
          id: logicFunction.id,
          name: logicFunction.name,
          displayName:
            logicFunction.workflowActionTriggerSettings?.label ??
            logicFunction.name,
          description: logicFunction.description,
        })),
      },
    };
  }
}
