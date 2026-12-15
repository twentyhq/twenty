import { t } from '@lingui/core/macro';
import omit from 'lodash.omit';
import { ToolCategory } from 'twenty-shared/ai';
import { type APP_LOCALES, SOURCE_LOCALE } from 'twenty-shared/translations';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-widget/constants/page-layout-widget-read-access-policy.constant';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';
import { type AllPageLayoutWidgetConfiguration } from 'src/engine/metadata-modules/page-layout-widget/types/all-page-layout-widget-configuration.type';
import { graphConfigurationSchema } from 'src/engine/metadata-modules/page-layout/tools/schemas/widget.schema';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { getPageLayoutWidgetInlineEditingSetting } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-inline-editing-setting.util';
import { getPageLayoutWidgetLayoutAndView } from 'src/engine/metadata-modules/page-layout/tools/utils/get-page-layout-widget-layout-and-view.util';
import {
  getObjectMetadataId,
  resolveConfigurationFieldNamesToIds,
} from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-field-names-to-metadata-ids.util';
import { AggregateChartDataService } from 'src/modules/dashboard/chart-data/services/aggregate-chart-data.service';
import { BarChartDataService } from 'src/modules/dashboard/chart-data/services/bar-chart-data.service';
import { LineChartDataService } from 'src/modules/dashboard/chart-data/services/line-chart-data.service';
import { PieChartDataService } from 'src/modules/dashboard/chart-data/services/pie-chart-data.service';
import { type GetWidgetDataToolResult } from 'src/modules/dashboard/tools/types/get-widget-data-tool-result.type';
import { buildPageLayoutWidgetToolOutput } from 'src/engine/metadata-modules/page-layout/tools/utils/build-page-layout-widget-tool-output.util';

const CHART_DISPLAY_SETTINGS = [
  'formattedToRawLookup',
  'showLegend',
  'showDataLabels',
  'layout',
  'groupMode',
];

const getWidgetDataSchema = z
  .strictObject({
    widgetId: z
      .uuid()
      .optional()
      .describe('Saved widget id, from get_page_layout.'),
    widget: z
      .strictObject({
        objectName: z.string().describe('Object the chart aggregates.'),
        configuration: graphConfigurationSchema,
      })
      .optional()
      .describe(
        'An unsaved chart, to check what it would show before saving it. Same configuration as a dashboard chart widget; field names work in place of ids.',
      ),
  })
  .refine(({ widgetId, widget }) => isDefined(widgetId) !== isDefined(widget), {
    error: 'Pass either widgetId or widget.',
  });

type ChartDataParams = {
  workspaceId: string;
  objectMetadataId: string;
  widgetId?: string;
  authContext: WorkspaceAuthContext;
  locale: keyof typeof APP_LOCALES;
};

@DefineTool({
  name: 'get_widget_data',
  isReadOnly: true,
  description: `Get a widget and what it shows, computed like the app does: a KPI's value, a bar or line chart's series, a pie chart's slices, a rich-text widget's markdown or an iframe's URL. Pass widgetId for a saved widget, or widget to preview an unsaved chart. Chart values respect the widget's filters and the caller's record permissions; currency values are in major units, percentages are 0-100, the earliest or latest date is an ISO date, and a pie chart's total covers all its records, also when slices are cut off. Record tables return their view (read its records with get_view_query_parameters and find_records) and data: null, as do widgets without data.`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY,
  icon: 'IconChartBar',
})
export class GetWidgetDataTool extends BaseTool<typeof getWidgetDataSchema> {
  readonly inputSchema = getWidgetDataSchema;

  constructor(
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly aggregateChartDataService: AggregateChartDataService,
    private readonly barChartDataService: BarChartDataService,
    private readonly lineChartDataService: LineChartDataService,
    private readonly pieChartDataService: PieChartDataService,
  ) {
    super();
  }

  async execute({
    input,
    context: { workspaceId, authContext, locale },
  }: ToolExecuteArgs<typeof getWidgetDataSchema>): Promise<
    ToolOutput<GetWidgetDataToolResult>
  > {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Cannot read widget data without an authenticated caller',
        error: 'MISSING_AUTH_CONTEXT',
      };
    }

    try {
      if (isDefined(input.widget)) {
        const identifierMaps =
          await this.pageLayoutToolService.computePageLayoutIdentifierMaps({
            workspaceId,
          });
        const objectMetadataId = getObjectMetadataId({
          objectMetadataId: undefined,
          objectName: input.widget.objectName,
          maps: identifierMaps,
        });

        if (!isDefined(objectMetadataId)) {
          const objectName = input.widget.objectName;

          throw new PageLayoutWidgetException(
            t`Unknown object "${objectName}". Call get_workspace_schema for the object names.`,
            PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
          );
        }

        const data = await this.computeData({
          configuration: resolveConfigurationFieldNamesToIds(
            input.widget.configuration,
            objectMetadataId,
            identifierMaps,
          ),
          chartDataParams: {
            workspaceId,
            objectMetadataId,
            authContext,
            locale: locale ?? SOURCE_LOCALE,
          },
        });

        return {
          success: true,
          message: 'Computed the data of the unsaved chart',
          result: { data },
        };
      }

      const activeWidget = isDefined(input.widgetId)
        ? await this.pageLayoutToolService.findActiveWidgetWithPageLayout({
            widgetId: input.widgetId,
            workspaceId,
          })
        : null;

      if (!isDefined(activeWidget)) {
        return {
          success: false,
          message: 'Widget not found.',
          error: 'PAGE_LAYOUT_WIDGET_NOT_FOUND',
        };
      }

      const { widget, pageLayout, flatViewMaps } = activeWidget;
      const { view } = getPageLayoutWidgetLayoutAndView({
        configuration: widget.configuration,
        flatViewMaps,
      });
      const widgetOutput = {
        ...buildPageLayoutWidgetToolOutput({
          widget,
          maps: await this.pageLayoutToolService.getWidgetToolOutputMaps(
            workspaceId,
          ),
        }),
        pageLayoutId: pageLayout.id,
        pageLayoutTabId: widget.pageLayoutTabId,
        isUIEditable: getPageLayoutWidgetInlineEditingSetting({
          configuration: widget.configuration,
          view,
          pageLayoutType: pageLayout.type,
        }),
      };
      const viewOutput = isDefined(view)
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
        : null;

      const data = isDefined(widget.objectMetadataId)
        ? await this.computeData({
            configuration: widget.configuration,
            chartDataParams: {
              workspaceId,
              objectMetadataId: widget.objectMetadataId,
              widgetId: widget.id,
              authContext,
              locale: locale ?? SOURCE_LOCALE,
            },
          })
        : this.getStaticData(widget.configuration);

      return {
        success: true,
        message: `Read widget "${widget.title}"`,
        result: { widget: widgetOutput, view: viewOutput, data },
      };
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to read widget data: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }

  private getStaticData(configuration: AllPageLayoutWidgetConfiguration) {
    switch (configuration.configurationType) {
      case WidgetConfigurationType.STANDALONE_RICH_TEXT:
        return { markdown: configuration.body?.markdown ?? null };
      case WidgetConfigurationType.IFRAME:
        return { url: configuration.url };
      default:
        return null;
    }
  }

  private async computeData({
    configuration,
    chartDataParams,
  }: {
    configuration: AllPageLayoutWidgetConfiguration;
    chartDataParams: ChartDataParams;
  }) {
    switch (configuration.configurationType) {
      case WidgetConfigurationType.AGGREGATE_CHART:
        return this.aggregateChartDataService.getAggregateChartData({
          ...chartDataParams,
          configuration,
        });
      case WidgetConfigurationType.BAR_CHART:
        return omit(
          await this.barChartDataService.getBarChartData({
            ...chartDataParams,
            configuration,
          }),
          CHART_DISPLAY_SETTINGS,
        );
      case WidgetConfigurationType.LINE_CHART:
        return omit(
          await this.lineChartDataService.getLineChartData({
            ...chartDataParams,
            configuration,
          }),
          CHART_DISPLAY_SETTINGS,
        );
      case WidgetConfigurationType.PIE_CHART: {
        // The slices can be cut off and AVG/MIN/MAX don't add up, so the total is its own query
        const [{ data, hasTooManyGroups }, { value: total }] =
          await Promise.all([
            this.pieChartDataService.getPieChartData({
              ...chartDataParams,
              configuration,
            }),
            this.aggregateChartDataService.getAggregateChartData({
              ...chartDataParams,
              configuration,
            }),
          ]);

        return { data, total, hasTooManyGroups };
      }
      default:
        return this.getStaticData(configuration);
    }
  }
}
