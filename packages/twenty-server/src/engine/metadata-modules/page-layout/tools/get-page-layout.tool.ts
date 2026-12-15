import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import { DashboardPageLayoutAdapterService } from 'src/engine/metadata-modules/page-layout/tools/services/dashboard-page-layout-adapter.service';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { type PageLayoutToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-tool-output.type';
import { buildPageLayoutToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-tool-output.util';

const getPageLayoutSchema = z.strictObject({
  id: z
    .uuid()
    .describe('Page layout id from list_page_layouts, or a dashboard id.'),
});

@DefineTool({
  name: 'get_page_layout',
  description:
    'Get a page layout (dashboard, record page or standalone page) with its tabs in order and their widgets: position, object, configuration and, for record tables, the layout of their view. Field ids in configurations come with their field names. Use get_widget_data to read what a widget shows.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
  icon: 'IconAppWindow',
  isReadOnly: true,
})
export class GetPageLayoutTool extends BaseTool<typeof getPageLayoutSchema> {
  readonly inputSchema = getPageLayoutSchema;

  constructor(
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly dashboardPageLayoutAdapterService: DashboardPageLayoutAdapterService,
  ) {
    super();
  }

  async execute({
    input: { id },
    context: { workspaceId, authContext },
  }: ToolExecuteArgs<typeof getPageLayoutSchema>): Promise<
    ToolOutput<PageLayoutToolOutput>
  > {
    try {
      const { pageLayout, dashboard } =
        await this.dashboardPageLayoutAdapterService.findPageLayoutWithDashboardOrThrow(
          { id, workspaceId, authContext },
        );
      const output = buildPageLayoutToolOutput({
        pageLayout,
        dashboardId: dashboard?.id,
        maps: await this.pageLayoutToolService.getWidgetToolOutputMaps(
          workspaceId,
        ),
      });
      const name = dashboard?.title ?? output.name;

      return {
        success: true,
        message: `Retrieved "${name}" with ${output.tabs.length} tab(s)`,
        result: { ...output, name },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to get page layout: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}
