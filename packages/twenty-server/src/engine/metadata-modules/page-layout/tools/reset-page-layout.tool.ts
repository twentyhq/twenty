import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PageLayoutResetService } from 'src/engine/metadata-modules/page-layout/services/page-layout-reset.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';

const resetPageLayoutSchema = z.strictObject({
  target: z
    .enum(['PAGE_LAYOUT', 'PAGE_LAYOUT_TAB', 'PAGE_LAYOUT_WIDGET'])
    .describe(
      'What id names: a whole page layout, one tab, or one Fields widget.',
    ),
  id: z
    .uuid()
    .describe(
      'Page layout, tab or widget ID from list_record_page_layouts or get_dashboard.',
    ),
});

@DefineTool({
  name: 'reset_page_layout',
  isDestructive: true,
  description:
    'Reset a record-page layout, one of its tabs or one of its Fields widgets to the default the app ships, like "Reset to default" in the layout editor. Discards every change made to the target, restoring deleted tabs and widgets and removing added ones. Only layouts that ship with an app can be reset; dashboards and custom layouts cannot.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconRefresh',
})
export class ResetPageLayoutTool extends BaseTool<
  typeof resetPageLayoutSchema
> {
  readonly inputSchema = resetPageLayoutSchema;

  constructor(private readonly pageLayoutResetService: PageLayoutResetService) {
    super();
  }

  async execute({
    input: { target, id },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof resetPageLayoutSchema>): Promise<ToolOutput> {
    try {
      switch (target) {
        case 'PAGE_LAYOUT': {
          const pageLayout =
            await this.pageLayoutResetService.resetPageLayoutToDefault({
              id,
              workspaceId,
            });

          return {
            success: true,
            message: `Page layout "${pageLayout.name}" reset to default`,
            result: { target, id, name: pageLayout.name },
          };
        }
        case 'PAGE_LAYOUT_TAB': {
          const tab =
            await this.pageLayoutResetService.resetPageLayoutTabToDefault({
              id,
              workspaceId,
            });

          return {
            success: true,
            message: `Tab "${tab.title}" reset to default`,
            result: { target, id, title: tab.title },
          };
        }
        case 'PAGE_LAYOUT_WIDGET': {
          const widget =
            await this.pageLayoutResetService.resetPageLayoutWidgetToDefault({
              id,
              workspaceId,
            });

          return {
            success: true,
            message: `Widget "${widget.title}" reset to default`,
            result: { target, id, title: widget.title },
          };
        }
      }
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to reset ${target}: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}
