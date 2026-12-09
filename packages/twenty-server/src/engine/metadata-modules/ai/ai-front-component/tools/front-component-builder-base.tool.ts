import { isDefined } from 'twenty-shared/utils';

import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolInputSchema } from 'src/engine/core-modules/tool-provider/types/tool-input-schema.type';

export abstract class FrontComponentBuilderBaseTool<
  TInputSchema extends ToolInputSchema = ToolInputSchema,
> extends BaseTool<TInputSchema> {
  isAvailableToCaller(context: Pick<ToolContext, 'userWorkspaceId'>): boolean {
    return isDefined(context.userWorkspaceId);
  }

  protected getUserWorkspaceIdOrThrow({
    userWorkspaceId,
  }: Pick<ToolContext, 'userWorkspaceId'>): string {
    if (!isDefined(userWorkspaceId)) {
      throw new Error('Frontend component tools require a workspace member');
    }

    return userWorkspaceId;
  }
}
