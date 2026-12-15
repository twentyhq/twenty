import { ToolCategory } from 'twenty-shared/ai';

import { getFrontComponentDraftOriginOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/get-front-component-draft-origin-or-throw.util';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { AiFrontComponentService } from 'src/engine/metadata-modules/ai/ai-front-component/ai-front-component.service';
import { FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-builder-tool-access-policy.constant';
import { frontComponentDraftIdSchema } from 'src/engine/metadata-modules/ai/ai-front-component/schemas/front-component-draft-id.schema';
import { FrontComponentBuilderBaseTool } from 'src/engine/metadata-modules/ai/ai-front-component/tools/front-component-builder-base.tool';

@DefineTool({
  name: 'get_front_component_draft',
  category: ToolCategory.FRONT_COMPONENT,
  accessPolicy: FRONT_COMPONENT_BUILDER_TOOL_ACCESS_POLICY,
  icon: 'IconLayoutGridAdd',
  isReadOnly: true,
  description:
    'Read a draft source, sample data, checksum, revision status and reported browser error to revise a preview. No reported error does not prove rendering succeeded.',
})
export class GetFrontComponentDraftTool extends FrontComponentBuilderBaseTool<
  typeof frontComponentDraftIdSchema
> {
  readonly inputSchema = frontComponentDraftIdSchema;

  constructor(
    private readonly aiFrontComponentService: AiFrontComponentService,
  ) {
    super();
  }

  async execute({
    input: { draftId },
    context,
  }: ToolExecuteArgs<typeof frontComponentDraftIdSchema>): Promise<ToolOutput> {
    const draft = await this.aiFrontComponentService.getDraftOrThrow({
      workspaceId: context.workspaceId,
      userWorkspaceId: this.getUserWorkspaceIdOrThrow(context),
      draftId,
      access: {
        action: 'read',
        origin: getFrontComponentDraftOriginOrThrow(context),
      },
    });

    return {
      success: true,
      message: 'Component draft retrieved.',
      result: {
        draftId: draft.id,
        expiresAt: new Date(draft.expiresAt).toISOString(),
        checksum: draft.checksum,
        name: draft.name,
        source: draft.source,
        query: draft.query,
        sampleRecords: draft.sampleRecords,
        pageLayoutType: draft.pageLayoutType,
        isCurrent: !draft.isSuperseded,
        publishedComponentId: draft.publishedComponentId,
        previewError: draft.previewError,
      },
    };
  }
}
