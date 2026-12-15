import {
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
  ToolCategory,
} from 'twenty-shared/ai';

import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { WorkspaceDomainsService } from 'src/engine/core-modules/domain/workspace-domains/services/workspace-domains.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AiFrontComponentService } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.service';
import { FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-builder-tool-access-policy.constant';
import { FRONT_COMPONENT_UI_INSTRUCTIONS } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-ui-instructions.constant';
import { frontComponentDraftSchema } from 'src/engine/metadata-modules/ai/ai-front-component/schemas/front-component-draft.schema';
import { FrontComponentBuilderBaseTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/front-component-builder-base.tool';

@DefineTool({
  name: PREVIEW_FRONT_COMPONENT_TOOL_NAME,
  category: ToolCategory.FRONT_COMPONENT,
  accessPolicy: FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY,
  icon: 'IconLayoutGridAdd',
  description:
    'Create or revise a frontend component preview with sample data. Inspect object metadata first. Choose one surface, DASHBOARD or RECORD_PAGE. Pass previousDraftId to revise a draft. Returns draftId and checksum after compilation, without saving the component or confirming browser rendering. Use get_front_component_draft to read reported browser errors. If reviewUrl is returned, give it to the user to preview and approve saving in Twenty. Check publishedComponentId with get_front_component_draft before offering placement.' +
    FRONT_COMPONENT_UI_INSTRUCTIONS,
})
export class PreviewFrontComponentTool extends FrontComponentBuilderBaseTool<
  typeof frontComponentDraftSchema
> {
  readonly inputSchema = frontComponentDraftSchema;

  constructor(
    private readonly aiFrontComponentService: AiFrontComponentService,
    private readonly workspaceDomainsService: WorkspaceDomainsService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof frontComponentDraftSchema>): Promise<ToolOutput> {
    const result = await this.aiFrontComponentService.createDraft({
      draftInput: input,
      context,
    });

    if (context.isMcpClientCall && isDefined(context.authContext)) {
      const reviewUrl = this.workspaceDomainsService.buildWorkspaceURL({
        workspace: context.authContext.workspace,
        pathname: getAppPath(AppPath.FrontComponentReview, {
          draftId: result.draftId,
        }),
      });

      return {
        success: true,
        message:
          'Open the review link in Twenty to preview and approve saving this revision. The link expires in 24 hours.',
        result: { ...result, reviewUrl: reviewUrl.toString() },
      };
    }

    return {
      success: true,
      message: 'Component preview built with sample data.',
      result,
    };
  }
}
