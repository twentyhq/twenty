import { ToolCategory } from 'twenty-shared/ai';
import { RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { getPageLayoutWidgetLayoutAndView } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout-and-view.util';
import { ViewWidgetUpsertService } from 'src/engine/metadata-modules/view/services/view-widget-upsert.service';

const updatePageLayoutWidgetViewSchema = z.strictObject({
  id: z
    .uuid()
    .describe('Widget ID from list_record_page_layouts or get_dashboard.'),
  type: z
    .enum(RECORD_TABLE_WIDGET_LAYOUT_VIEW_TYPES)
    .optional()
    .describe(
      'New layout of the existing widget view, for example LIST_WIDGET.',
    ),
  mainGroupByFieldMetadataId: z
    .uuid()
    .nullable()
    .optional()
    .describe(
      'Group by a single-select field on the view object. Pass null to clear grouping on Table or List.',
    ),
  shouldHideEmptyGroups: z
    .boolean()
    .optional()
    .describe('Hide groups with no records.'),
});

@DefineTool({
  name: 'update_page_layout_widget_view',
  isDestructive: true,
  description:
    'Update the layout or grouping of an existing Related Records or Record Table widget view. Kanban requires a group-by field and Calendar requires a date field.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class UpdatePageLayoutWidgetViewTool extends BaseTool<
  typeof updatePageLayoutWidgetViewSchema
> {
  readonly inputSchema = updatePageLayoutWidgetViewSchema;

  constructor(
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly viewWidgetUpsertService: ViewWidgetUpsertService,
  ) {
    super();
  }

  async execute({
    input: { id: widgetId, ...settings },
    context: { workspaceId },
  }: ToolExecuteArgs<typeof updatePageLayoutWidgetViewSchema>) {
    if (Object.keys(settings).length === 0) {
      return {
        success: false,
        message: 'Provide at least one widget view setting.',
      };
    }
    const activeWidget =
      await this.pageLayoutToolService.findActiveWidgetWithPageLayout({
        widgetId,
        workspaceId,
      });
    const layoutAndView =
      activeWidget &&
      getPageLayoutWidgetLayoutAndView({
        configuration: activeWidget.widget.configuration,
        flatViewMaps: activeWidget.flatViewMaps,
      });

    if (!isDefined(layoutAndView?.view) || !isDefined(layoutAndView.layout)) {
      return {
        success: false,
        message: 'Widget has no available record table view.',
      };
    }

    const view = await this.viewWidgetUpsertService.upsertViewWidget({
      workspaceId,
      input: { widgetId, view: settings },
    });

    return {
      success: true,
      message: 'Widget view updated.',
      result: {
        widgetId,
        viewId: view.id,
        type: settings.type ?? layoutAndView.view.type,
      },
    };
  }
}
