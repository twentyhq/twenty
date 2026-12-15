import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AiFrontComponentService } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.service';
import { FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-builder-tool-access-policy.constant';
import { PUBLISH_FRONT_COMPONENT_TOOL } from 'src/engine/metadata-modules/ai/ai-front-component/constants/publish-front-component-tool.constant';
import { frontComponentDraftIdSchema } from 'src/engine/metadata-modules/ai/ai-front-component/schemas/front-component-draft-id.schema';
import { FrontComponentBuilderBaseTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/front-component-builder-base.tool';

const publishFrontComponentInputSchema = frontComponentDraftIdSchema.extend({
  checksum: z.string().regex(/^[a-f0-9]{64}$/),
});

@DefineTool({
  name: PUBLISH_FRONT_COMPONENT_TOOL.name,
  category: ToolCategory.FRONT_COMPONENT,
  accessPolicy: FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY,
  icon: 'IconLayoutGridAdd',
  approval: PUBLISH_FRONT_COMPONENT_TOOL.approval,
  description:
    'Save the exact preview revision to the Workspace app. Use propose_tool_call with the draftId and checksum returned by the preview, and wait for explicit approval. Never call this tool directly. Saving makes the component available in the widget picker; it does not place a widget. Saved components use the normal app SDK and permissions.',
})
export class PublishFrontComponentTool extends FrontComponentBuilderBaseTool<
  typeof publishFrontComponentInputSchema
> {
  readonly inputSchema = publishFrontComponentInputSchema;

  constructor(
    private readonly aiFrontComponentService: AiFrontComponentService,
  ) {
    super();
  }

  async execute({
    input: { draftId, checksum },
    context,
  }: ToolExecuteArgs<
    typeof publishFrontComponentInputSchema
  >): Promise<ToolOutput> {
    return {
      success: true,
      message: 'Component saved to the Workspace app.',
      result: await this.aiFrontComponentService.publish({
        draftId,
        checksum,
        context,
        approval: {
          type: 'chat',
          threadId: context.threadId,
          approvedToolName: context.approvedToolName,
        },
      }),
    };
  }
}
