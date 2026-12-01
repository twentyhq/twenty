import { isUndefined } from '@sniptt/guards';
import { ToolCategory } from 'twenty-shared/ai';
import { PageLayoutType } from 'twenty-shared/types';
import { isDefined, isEmptyObject } from 'twenty-shared/utils';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { updatePageLayoutWidgetViewInputSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/update-page-layout-widget-view-input.schema';
import { PageLayoutWidgetViewToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-widget-view-tool.service';
import { type PageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-tool-output.type';
import { type PageLayoutWidgetViewToolContext } from 'src/engine/metadata-modules/page-layout/tools/types/page-layout-widget-view-tool-context.type';
import { buildPageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-tool-output.util';
import { computeWidgetViewFieldsUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-fields-upsert.util';
import { computeWidgetViewFiltersUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-filters-upsert.util';
import { computeWidgetViewSettingsUpdate } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-settings-update.util';
import { computeWidgetViewSortsUpsert } from 'src/engine/metadata-modules/page-layout/tools/utils/compute-widget-view-sorts-upsert.util';
import {
  ViewException,
  ViewExceptionCode,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { ViewWidgetUpsertService } from 'src/engine/metadata-modules/view/services/view-widget-upsert.service';

const buildUpdatedMessage = ({
  flatWidget,
  pageLayout,
}: PageLayoutWidgetViewToolContext) =>
  pageLayout.type === PageLayoutType.RECORD_PAGE &&
  isDefined(pageLayout.flatObjectMetadata)
    ? `Updated widget "${flatWidget.title}". This applies on every ${pageLayout.flatObjectMetadata.labelSingular} record.`
    : `Updated widget "${flatWidget.title}".`;

@DefineTool({
  name: 'update_page_layout_widget_view',
  isDestructive: true,
  description:
    "Change the embedded view of a Related Records widget (record page widget of type FIELD in a Table, Kanban, List or Calendar layout) or of a record table widget (dashboards or record pages). Edit Layout labels map to: Layout → layout; Group by → mainGroupByFieldName (null = None, required for KANBAN); Hide empty groups → shouldHideEmptyGroups; Date field / Calendar view → calendarFieldName / calendarLayout; Fields → fields; Filter → filters (+ filterGroups); Sort → sorts. Title and placement → update_page_layout_widget. The Field, Card or Editor layouts, Allow editing and Visibility are changed by the user in Edit Layout. Call get_page_layout_widget first: field names resolve against its view.objectName, not the page's object. Omitted keys stay unchanged; fields, filters and sorts each replace their whole set. Changes apply to this widget on every record of the page's object. Never edit *_WIDGET views with upsert_complete_view or other view tools.",
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class UpdatePageLayoutWidgetViewTool extends BaseTool<
  typeof updatePageLayoutWidgetViewInputSchema
> {
  readonly inputSchema = updatePageLayoutWidgetViewInputSchema;

  constructor(
    private readonly pageLayoutWidgetViewToolService: PageLayoutWidgetViewToolService,
    private readonly viewWidgetUpsertService: ViewWidgetUpsertService,
  ) {
    super();
  }

  async execute({
    input,
    context,
  }: ToolExecuteArgs<typeof updatePageLayoutWidgetViewInputSchema>): Promise<
    ToolOutput<PageLayoutWidgetToolOutput>
  > {
    const { workspaceId } = context;
    const { widgetId, fields, filters, filterGroups, sorts, ...settingsInput } =
      input;

    const widgetContext =
      await this.pageLayoutWidgetViewToolService.loadContextOrThrow({
        workspaceId,
        widgetId,
      });

    const snapshot =
      this.pageLayoutWidgetViewToolService.findEditableWidgetViewOrThrow(
        widgetContext,
      );

    const hasSettingsInput = Object.values(settingsInput).some(
      (value) => !isUndefined(value),
    );

    if (
      !hasSettingsInput &&
      [fields, filters, filterGroups, sorts].every(isUndefined)
    ) {
      return {
        success: true,
        message: 'No changes requested',
        result: buildPageLayoutWidgetToolOutput(widgetContext),
      };
    }

    if (isDefined(filterGroups) && !isDefined(filters)) {
      throw new ViewException(
        'filterGroups is only read together with filters. Send the complete filters list from get_page_layout_widget with it.',
        ViewExceptionCode.INVALID_VIEW_DATA,
      );
    }

    const { flatFieldMetadataMaps, flatObjectMetadataMaps } =
      widgetContext.flatEntityMaps;

    const viewSettings = hasSettingsInput
      ? computeWidgetViewSettingsUpdate({
          input: settingsInput,
          snapshot,
          flatFieldMetadataMaps,
        })
      : {};

    const filtersUpsert = isDefined(filters)
      ? computeWidgetViewFiltersUpsert({
          filters,
          filterGroups,
          snapshot,
          flatFieldMetadataMaps,
          flatObjectMetadataMaps,
        })
      : undefined;

    await this.viewWidgetUpsertService.upsertViewWidget({
      input: {
        widgetId,
        ...(!isEmptyObject(viewSettings) && { view: viewSettings }),
        ...(isDefined(fields) && {
          viewFields: computeWidgetViewFieldsUpsert({
            fields,
            snapshot,
            flatFieldMetadataMaps,
          }),
        }),
        ...(isDefined(filtersUpsert) && filtersUpsert),
        ...(isDefined(sorts) && {
          viewSorts: computeWidgetViewSortsUpsert({
            sorts,
            snapshot,
            flatFieldMetadataMaps,
          }),
        }),
      },
      workspaceId,
    });

    const updatedWidgetContext =
      await this.pageLayoutWidgetViewToolService.loadContextOrThrow({
        workspaceId,
        widgetId,
      });

    return {
      success: true,
      message: buildUpdatedMessage(updatedWidgetContext),
      result: buildPageLayoutWidgetToolOutput(updatedWidgetContext),
    };
  }
}
