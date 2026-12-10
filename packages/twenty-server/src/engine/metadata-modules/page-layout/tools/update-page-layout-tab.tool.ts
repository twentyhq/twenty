import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';

const updatePageLayoutTabSchema = z
  .object({
    id: z
      .uuid()
      .describe('Tab ID from list_record_page_layouts or get_dashboard.'),
    move: z
      .enum(['left', 'right'])
      .optional()
      .describe('Move one active tab left or right, as in Edit Layout.'),
    title: z.string().trim().min(1).optional(),
    icon: z
      .string()
      .trim()
      .min(1)
      .nullable()
      .optional()
      .describe(
        'Icon identifier, for example IconBriefcase. Pass null to clear it.',
      ),
  })
  .refine(
    ({ title, icon, move }) =>
      isDefined(title) || icon !== undefined || isDefined(move),
    'Provide a title, an icon, or a move direction.',
  );

@DefineTool({
  name: 'update_page_layout_tab',
  isDestructive: true,
  description:
    'Rename a dashboard or record-page tab, change its icon, or move it left or right. Record-page changes apply to all records of that object.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class UpdatePageLayoutTabTool extends BaseTool<
  typeof updatePageLayoutTabSchema
> {
  readonly inputSchema = updatePageLayoutTabSchema;

  constructor(private readonly pageLayoutTabService: PageLayoutTabService) {
    super();
  }

  async execute({
    input: { id, move, ...updateData },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof updatePageLayoutTabSchema>) {
    const tab = await this.pageLayoutTabService.update({
      id,
      updateData,
      move,
      workspaceId,
    });

    return {
      success: true,
      message: `Tab "${tab.title}" updated`,
      result: {
        id: tab.id,
        title: tab.title,
        icon: tab.icon,
        position: tab.position,
      },
    };
  }
}
