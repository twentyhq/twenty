import { PageLayoutAccessService } from 'src/engine/metadata-modules/page-layout-access/services/page-layout-access.service';
import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';

const updatePageLayoutTabSchema = z
  .strictObject({
    id: z
      .uuid()
      .describe('Tab ID from list_record_page_layouts or get_dashboard.'),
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
    position: z
      .number()
      .optional()
      .describe(
        'New position. Tabs are ordered by position: to move a tab between two others, pass a value between their positions.',
      ),
  })
  .refine(
    ({ title, icon, position }) =>
      title !== undefined || icon !== undefined || position !== undefined,
    'Provide a title, an icon or a position.',
  );

@DefineTool({
  name: 'update_page_layout_tab',
  isDestructive: true,
  description:
    'Rename, change the icon of, or reorder a dashboard or record-page tab. Record-page changes apply to all records of that object.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class UpdatePageLayoutTabTool extends BaseTool<
  typeof updatePageLayoutTabSchema
> {
  readonly inputSchema = updatePageLayoutTabSchema;

  constructor(
    private readonly pageLayoutAccessService: PageLayoutAccessService,
    private readonly pageLayoutTabService: PageLayoutTabService,
  ) {
    super();
  }

  async execute({
    input: { id, ...updateData },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof updatePageLayoutTabSchema>) {
    await this.pageLayoutAccessService.assertCanUpdateOrThrow({
      workspaceId,
      pageLayoutTabIds: [id],
      authContext,
    });

    const tab = await this.pageLayoutTabService.update({
      id,
      workspaceId,
      updateData,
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
