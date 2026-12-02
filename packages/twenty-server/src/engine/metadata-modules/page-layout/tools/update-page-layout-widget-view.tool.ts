import { ToolCategory } from 'twenty-shared/ai';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { updatePageLayoutWidgetViewInputSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';
import { PageLayoutWidgetToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-widget-tool.service';
import {
  toPageLayoutWidgetResult,
  type PageLayoutWidgetResult,
} from 'src/engine/metadata-modules/page-layout/tools/utils/to-page-layout-widget-result.util';
import { computeWidgetViewFieldsToUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-fields-to-upsert.util';
import { computeWidgetViewFiltersToUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-filters-to-upsert.util';
import { computeWidgetViewSettingsUpdate } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-settings-update.util';
import { computeWidgetViewSortsToUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-sorts-to-upsert.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { ViewWidgetUpsertService } from 'src/engine/metadata-modules/view/services/view-widget-upsert.service';

@DefineTool({
  name: 'update_page_layout_widget_view',
  isDestructive: true,
  description: `Update the embedded view of a Related Records or record table widget. Get the widgetId and current settings with get_page_layout_widget. Field names refer to view.objectName. Omitted settings are preserved. Record-page widgets are shared by every record of the object.`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class UpdatePageLayoutWidgetViewTool extends BaseTool<
  typeof updatePageLayoutWidgetViewInputSchema
> {
  readonly inputSchema = updatePageLayoutWidgetViewInputSchema;

  constructor(
    private readonly pageLayoutWidgetToolService: PageLayoutWidgetToolService,
    private readonly viewWidgetUpsertService: ViewWidgetUpsertService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof updatePageLayoutWidgetViewInputSchema>): Promise<
    ToolOutput<PageLayoutWidgetResult>
  > {
    const { workspaceId } = context;
    const { widgetId, fields, sorts, filters, filterGroups, ...settings } =
      input;
    const details = await this.pageLayoutWidgetToolService.getWidgetDetails({
      widgetId,
      workspaceId,
    });
    const { view, flatFieldMetadataMaps, flatObjectMetadataMaps } = details;
    if (!isDefined(view)) {
      throw new ViewException(
        details.viewUnavailableReason ?? 'This widget has no embedded view.',
        ViewExceptionCode.VIEW_NOT_FOUND,
      );
    }

    if (isDefined(filterGroups) && !isDefined(filters)) {
      throw new ViewException(
        'Provide filters when changing filterGroups.',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    const viewSettings = isEmptyObject(settings)
      ? {}
      : computeWidgetViewSettingsUpdate({
          input: settings,
          view,
          flatFieldMetadataMaps,
        });
    if (
      isEmptyObject(viewSettings) &&
      !isDefined(fields) &&
      !isDefined(filters) &&
      !isDefined(sorts)
    ) {
      return {
        success: true,
        message: 'No changes requested',
        result: toPageLayoutWidgetResult(details),
      };
    }

    await this.viewWidgetUpsertService.upsertViewWidget({
      workspaceId,
      expectedViewId: view.id,
      input: {
        widgetId,
        view: isEmptyObject(viewSettings) ? undefined : viewSettings,
        viewFields: isDefined(fields)
          ? computeWidgetViewFieldsToUpsert({
              fields,
              view,
              flatFieldMetadataMaps,
            })
          : undefined,
        viewSorts: isDefined(sorts)
          ? computeWidgetViewSortsToUpsert({
              sorts,
              view,
              flatFieldMetadataMaps,
            })
          : undefined,
        ...(isDefined(filters) &&
          computeWidgetViewFiltersToUpsert({
            filters,
            filterGroups,
            view,
            flatFieldMetadataMaps,
            flatObjectMetadataMaps,
          })),
      },
    });

    const updated = await this.pageLayoutWidgetToolService.getWidgetDetails({
      widgetId,
      workspaceId,
    });
    return {
      success: true,
      message: `Updated widget "${updated.widget.title}".`,
      result: toPageLayoutWidgetResult(updated),
    };
  }
}
