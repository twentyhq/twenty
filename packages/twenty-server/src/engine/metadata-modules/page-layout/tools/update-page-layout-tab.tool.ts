import { ToolCategory } from 'twenty-shared/ai';
import { getPageLayoutTabPlacement, isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { type UpdatePageLayoutTabInputWithId } from 'src/engine/metadata-modules/flat-page-layout-tab/utils/from-update-page-layout-tab-input-to-flat-page-layout-tab-to-update-or-throw.util';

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
      title !== undefined || icon !== undefined || move !== undefined,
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

  constructor(
    private readonly pageLayoutTabService: PageLayoutTabService,
    private readonly pageLayoutToolService: PageLayoutToolService,
  ) {
    super();
  }

  async execute({
    input: { id, move, ...updateData },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof updatePageLayoutTabSchema>) {
    const tabUpdate: UpdatePageLayoutTabInputWithId = {
      id,
      update: updateData,
    };
    const updates = [tabUpdate];

    if (isDefined(move)) {
      const layout =
        await this.pageLayoutToolService.findActivePageLayoutForTabOrThrow({
          pageLayoutTabId: id,
          workspaceId,
        });
      const placement = getPageLayoutTabPlacement(
        { ...layout, tabs: layout.tabs ?? [] },
        id,
      );
      const neighbor = placement?.[move];

      if (
        !isDefined(placement) ||
        !isDefined(neighbor) ||
        placement.tab.position === neighbor.position
      ) {
        const message = `The tab cannot move ${move} from its current position.`;
        return { success: false, message, error: message };
      }

      tabUpdate.update.position = neighbor.position;
      updates.push({
        id: neighbor.id,
        update: { position: placement.tab.position },
      });
    }

    const [tab] = await this.pageLayoutTabService.updateMany({
      updates,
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
