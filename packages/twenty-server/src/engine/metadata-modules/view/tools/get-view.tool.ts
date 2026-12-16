import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { VIEW_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/view/constants/view-read-access-policy.constant';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { ViewToolOutputService } from 'src/engine/metadata-modules/view/tools/services/view-tool-output.service';

const getViewInputSchema = z.strictObject({
  id: z
    .uuid()
    .describe(
      "ID of the view, from list_views (or a widget's view id, from get_page_layout_widget).",
    ),
});

@DefineTool({
  name: 'get_view',
  isReadOnly: true,
  category: ToolCategory.VIEW,
  accessPolicy: VIEW_READ_ACCESS_POLICY,
  description:
    'Get a view with its settings, columns (extra related-record columns included), filters, filter groups, sorts and kanban groups, all by field name, in the exact shape save_view takes. To edit the view, send save_view its id with only the settings and lists you change.',
})
export class GetViewTool extends BaseTool<typeof getViewInputSchema> {
  readonly inputSchema = getViewInputSchema;

  constructor(
    private readonly viewService: ViewService,
    private readonly viewToolOutputService: ViewToolOutputService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof getViewInputSchema>): Promise<ToolOutput> {
    const view =
      await this.viewService.findByIdWithRelationsVisibleToCallerOrThrow({
        id: input.id,
        workspaceId,
      });

    return {
      success: true,
      message: `View "${view.name}"`,
      result: await this.viewToolOutputService.toSaveViewShape({
        view,
        workspaceId,
      }),
    };
  }
}
