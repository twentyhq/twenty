import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';

const deletePageLayoutTabSchema = z.strictObject({
  id: z
    .uuid()
    .describe('Tab ID from get_dashboard or list_record_page_layouts.'),
});

@DefineTool({
  name: 'delete_page_layout_tab',
  isDestructive: true,
  description:
    'Delete a dashboard or record-page tab with its widgets, like the layout editor: a tab that ships with the app is hidden and comes back with reset_page_layout. Record-page changes apply to all records of that object.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class DeletePageLayoutTabTool extends BaseTool<
  typeof deletePageLayoutTabSchema
> {
  readonly inputSchema = deletePageLayoutTabSchema;

  constructor(private readonly pageLayoutTabService: PageLayoutTabService) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof deletePageLayoutTabSchema>): Promise<ToolOutput> {
    try {
      const tab = await this.pageLayoutTabService.findByIdOrThrow({
        id,
        workspaceId,
      });
      const { isDeactivated } = await this.pageLayoutTabService.remove({
        id,
        workspaceId,
      });

      return {
        success: true,
        message: isDeactivated
          ? `Tab "${tab.title}" hidden; reset_page_layout on it or its page layout brings it back`
          : `Tab "${tab.title}" deleted`,
        result: { id, title: tab.title, isDeactivated },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to delete tab: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}
