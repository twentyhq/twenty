import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import { PageLayoutWidgetToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-widget-tool.service';
import {
  buildPageLayoutWidgetToolOutput,
  type PageLayoutWidgetToolOutput,
} from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-tool-output.util';

const getPageLayoutWidgetSchema = z.object({
  widgetId: z
    .uuid()
    .describe(
      'Widget id from list_record_page_layouts (record pages) or get_dashboard (dashboards)',
    ),
});

@DefineTool({
  name: 'get_page_layout_widget',
  isReadOnly: true,
  description: `Read a widget's configuration, visibility and embedded view. Find its widgetId with list_record_page_layouts or get_dashboard.
View field names refer to view.objectName. Extra columns carry extraColumnId. isScopedToCurrentRecord identifies the system filter that links related records to the open record.
Edit the widget with update_page_layout_widget and the embedded view with update_page_layout_widget_view.`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class GetPageLayoutWidgetTool extends BaseTool<
  typeof getPageLayoutWidgetSchema
> {
  readonly inputSchema = getPageLayoutWidgetSchema;

  constructor(
    private readonly pageLayoutWidgetToolService: PageLayoutWidgetToolService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof getPageLayoutWidgetSchema>): Promise<
    ToolOutput<PageLayoutWidgetToolOutput>
  > {
    const details = await this.pageLayoutWidgetToolService.getWidgetDetails({
      workspaceId: context.workspaceId,
      widgetId: input.widgetId,
    });

    return {
      success: true,
      message: `Widget "${details.widget.title}"`,
      result: buildPageLayoutWidgetToolOutput(details),
    };
  }
}
