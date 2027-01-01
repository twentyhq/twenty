import { isDefined } from 'twenty-shared/utils';

import { getCallingApplicationScope } from 'src/engine/core-modules/application/utils/get-calling-application-scope.util';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolInputSchema } from 'src/engine/core-modules/tool-provider/types/tool-input-schema.type';
import { type WorkflowToolContext } from 'src/modules/workflow/workflow-tools/types/workflow-tool-context.type';

export abstract class WorkflowBaseTool<
  TInputSchema extends ToolInputSchema = ToolInputSchema,
> extends BaseTool<TInputSchema> {
  // Workspace workflows can call any application, so only callers reaching them all get these tools
  isAvailableToCaller(context: ToolContext): boolean {
    return (
      isDefined(context.authContext) &&
      getCallingApplicationScope({
        callingApplication: context.application,
        operation: 'trigger',
        workspaceCustomApplicationId:
          context.authContext.workspace.workspaceCustomApplicationId,
      }).type === 'all'
    );
  }

  protected toWorkflowToolContextOrThrow({
    workspaceId,
    userWorkspaceId,
    authContext,
  }: Pick<
    ToolContext,
    'workspaceId' | 'userWorkspaceId' | 'authContext'
  >): WorkflowToolContext {
    if (!isDefined(authContext)) {
      throw new Error('Workflow tools require an authenticated caller');
    }

    return { workspaceId, userWorkspaceId, authContext };
  }
}
