import omit from 'lodash.omit';
import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-widget/constants/page-layout-widget-read-access-policy.constant';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { getPageLayoutWidgetInlineEditingSetting } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-inline-editing-setting.util';
import { getPageLayoutWidgetLayoutAndView } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout-and-view.util';

const getPageLayoutWidgetSchema = z.object({
  widgetId: z
    .uuid()
    .describe('Widget ID from list_record_page_layouts or get_dashboard.'),
});

@DefineTool({
  name: 'get_page_layout_widget',
  isReadOnly: true,
  description:
    'Read a page layout widget by ID, including its configuration and the layout settings of the view it displays. Use the returned view ID with get_view_fields, get_view_filters, or get_view_sorts for details.',
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class GetPageLayoutWidgetTool extends BaseTool<
  typeof getPageLayoutWidgetSchema
> {
  readonly inputSchema = getPageLayoutWidgetSchema;

  constructor(private readonly pageLayoutToolService: PageLayoutToolService) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof getPageLayoutWidgetSchema>) {
    const activeWidget =
      await this.pageLayoutToolService.findActiveWidgetWithPageLayout({
        widgetId: input.widgetId,
        workspaceId,
      });
    if (!isDefined(activeWidget)) {
      return {
        success: false,
        message: 'Page layout widget not found.',
        error: 'PAGE_LAYOUT_WIDGET_NOT_FOUND',
      };
    }

    const { widget, pageLayout, flatViewMaps } = activeWidget;
    const { layout, view } = getPageLayoutWidgetLayoutAndView({
      configuration: widget.configuration,
      flatViewMaps,
    });

    return {
      success: true,
      message: `Widget "${widget.title}"`,
      result: {
        widget: {
          id: widget.id,
          title: widget.title,
          type: widget.type,
          position: widget.position,
          pageLayoutId: pageLayout.id,
          pageLayoutTabId: widget.pageLayoutTabId,
          layout,
          isUIEditable: getPageLayoutWidgetInlineEditingSetting({
            configuration: widget.configuration,
            view,
            pageLayoutType: pageLayout.type,
          }),
          configuration: omit(widget.configuration, 'viewId'),
        },
        view: isDefined(view)
          ? {
              id: view.id,
              name: view.name,
              type: view.type,
              objectMetadataId: view.objectMetadataId,
              mainGroupByFieldMetadataId: view.mainGroupByFieldMetadataId,
              shouldHideEmptyGroups: view.shouldHideEmptyGroups,
              kanbanColumnWidth: view.kanbanColumnWidth,
              kanbanAggregateOperation: view.kanbanAggregateOperation,
              kanbanAggregateOperationFieldMetadataId:
                view.kanbanAggregateOperationFieldMetadataId,
              calendarFieldMetadataId: view.calendarFieldMetadataId,
              calendarEndFieldMetadataId: view.calendarEndFieldMetadataId,
              calendarLayout: view.calendarLayout,
              listPinnedFieldMetadataId: view.listPinnedFieldMetadataId,
            }
          : null,
      },
    };
  }
}
