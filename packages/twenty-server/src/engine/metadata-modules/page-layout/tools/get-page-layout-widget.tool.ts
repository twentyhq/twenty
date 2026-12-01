import { ToolCategory } from 'twenty-shared/ai';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/constants/page-layout-read-access-policy.constant';
import { PageLayoutWidgetViewToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-widget-view-tool.service';
import { type PageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-tool-output.type';
import { buildPageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-tool-output.util';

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
  description:
    "Read one page-layout widget's full configuration: title, placement, Layout (FIELD, CARD, EDITOR, TABLE, KANBAN, LIST, CALENDAR), Allow editing (isUIEditable), Visibility and, for Related Records and record table widgets, the embedded view: group by, hide empty groups, calendar settings, fields (columns) with order, visibility, column total (aggregateOperation), the field shown from related records (relationTargetFieldName) and the filters, sorts and limit applied to those related records (relationScope), filters, filter groups and sorts. Extra columns, a relation field shown again with another target field or scope, carry extraColumnId. View field names refer to view.objectName, the related object (e.g. opportunity on a company page). The filter that scopes a Related Records widget to the open record is never listed; isScopedToCurrentRecord reports it. Change the embedded view's layout, group by, hide empty groups, calendar settings, fields, filters and sorts with update_page_layout_widget_view, and the title or placement with update_page_layout_widget. Column totals, relation targets and scopes, and new extra columns are set by the user in Edit Layout.",
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_READ_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class GetPageLayoutWidgetTool extends BaseTool<
  typeof getPageLayoutWidgetSchema
> {
  readonly inputSchema = getPageLayoutWidgetSchema;

  constructor(
    private readonly pageLayoutWidgetViewToolService: PageLayoutWidgetViewToolService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof getPageLayoutWidgetSchema>): Promise<
    ToolOutput<PageLayoutWidgetToolOutput>
  > {
    const widgetContext =
      await this.pageLayoutWidgetViewToolService.loadContextOrThrow({
        workspaceId: context.workspaceId,
        widgetId: input.widgetId,
      });

    return {
      success: true,
      message: `Widget "${widgetContext.flatWidget.title}"`,
      result: buildPageLayoutWidgetToolOutput(widgetContext),
    };
  }
}
