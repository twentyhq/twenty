import omit from 'lodash.omit';
import { ToolCategory } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { WorkspaceManyOrAllFlatEntityMapsCacheService } from 'src/engine/metadata-modules/flat-entity/services/workspace-many-or-all-flat-entity-maps-cache.service';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { findFlatPageLayoutTabByIdOrThrow } from 'src/engine/metadata-modules/flat-page-layout-tab/utils/find-flat-page-layout-tab-by-id-or-throw.util';
import { resolveEffectiveFlatEntityProperty } from 'src/engine/metadata-modules/overrides/utils/resolve-effective-flat-entity-property.util';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
import { PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-widget/constants/page-layout-widget-read-access-policy.constant';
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

  constructor(
    private readonly widgetService: PageLayoutWidgetService,
    private readonly flatEntityMapsCacheService: WorkspaceManyOrAllFlatEntityMapsCacheService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId },
  }: ToolExecuteArgs<typeof getPageLayoutWidgetSchema>): Promise<ToolOutput> {
    const widget = await this.widgetService.findByIdOrThrow({
      id: input.widgetId,
      workspaceId,
    });
    const { flatPageLayoutTabMaps, flatPageLayoutMaps, flatViewMaps } =
      await this.flatEntityMapsCacheService.getOrRecomputeManyOrAllFlatEntityMaps(
        {
          workspaceId,
          flatMapsKeys: [
            'flatPageLayoutTabMaps',
            'flatPageLayoutMaps',
            'flatViewMaps',
          ],
        },
      );
    const tab = findFlatPageLayoutTabByIdOrThrow({
      id: widget.pageLayoutTabId,
      flatPageLayoutTabMaps,
    });
    const pageLayout = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: tab.pageLayoutId,
      flatEntityMaps: flatPageLayoutMaps,
    });
    if (
      !widget.isActive ||
      !resolveEffectiveFlatEntityProperty({
        metadataName: 'pageLayoutTab',
        flatEntity: tab,
        property: 'isActive',
      }) ||
      !isDefined(pageLayout) ||
      isDefined(pageLayout.deletedAt)
    ) {
      return {
        success: false,
        message: 'Page layout widget not found.',
        error: 'PAGE_LAYOUT_WIDGET_NOT_FOUND',
      };
    }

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
          pageLayoutTabId: tab.id,
          layout,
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
