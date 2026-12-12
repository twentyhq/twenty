import omit from 'lodash.omit';
import { ToolCategory } from 'twenty-shared/ai';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { getToolExecutionErrorMessage } from 'src/engine/core-modules/tool-provider/utils/build-tool-execution-failure.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout-widget/constants/page-layout-widget-read-access-policy.constant';
import { WidgetConfigurationType } from 'src/engine/metadata-modules/page-layout-widget/enums/widget-configuration-type.type';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { AggregateChartDataService } from 'src/modules/dashboard/chart-data/services/aggregate-chart-data.service';
import { BarChartDataService } from 'src/modules/dashboard/chart-data/services/bar-chart-data.service';
import { LineChartDataService } from 'src/modules/dashboard/chart-data/services/line-chart-data.service';
import { PieChartDataService } from 'src/modules/dashboard/chart-data/services/pie-chart-data.service';

// Rendering settings and lookups the app uses to draw a chart, not its data
const CHART_DISPLAY_SETTINGS = [
  'formattedToRawLookup',
  'showLegend',
  'showDataLabels',
  'layout',
  'groupMode',
];

const getPageLayoutWidgetDataSchema = z.strictObject({
  id: z
    .uuid()
    .describe('Widget ID from get_dashboard or list_record_page_layouts.'),
});

@DefineTool({
  name: 'get_page_layout_widget_data',
  isReadOnly: true,
  description: `Read what a widget shows, computed like the app does: a KPI's value, a bar or line chart's series, a pie chart's slices, a rich-text widget's markdown or an iframe's URL. Chart values respect the widget's filters and the caller's record permissions; currency values are in major units, percentages are 0-100, the earliest or latest date is an ISO date, and a pie chart's total covers all its records, also when slices are cut off. For record tables, it returns the view to read with get_view_query_parameters and find_records.`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_WIDGET_READ_ACCESS_POLICY,
  icon: 'IconChartBar',
})
export class GetPageLayoutWidgetDataTool extends BaseTool<
  typeof getPageLayoutWidgetDataSchema
> {
  readonly inputSchema = getPageLayoutWidgetDataSchema;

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
    input: { id },
    context: { workspaceId, authContext, locale },
  }: ToolExecuteArgs<
    typeof getPageLayoutWidgetDataSchema
  >): Promise<ToolOutput> {
    if (!isDefined(authContext)) {
      return {
        success: false,
        message: 'Cannot read widget data without an authenticated caller',
        error: 'MISSING_AUTH_CONTEXT',
      };
    }

    try {
      const activeWidget =
        await this.pageLayoutToolService.findActiveWidgetWithPageLayout({
          widgetId: id,
          workspaceId,
        });

      if (!isDefined(activeWidget)) {
        return {
          success: false,
          message: 'Page layout widget not found.',
          error: 'PAGE_LAYOUT_WIDGET_NOT_FOUND',
        };
      }

      const { widget } = activeWidget;
      const { configuration } = widget;
      const widgetSummary = {
        id: widget.id,
        title: widget.title,
        type: widget.type,
        configurationType: configuration.configurationType,
      };
      switch (configuration.configurationType) {
        case WidgetConfigurationType.STANDALONE_RICH_TEXT:
          return {
            success: true,
            message: `Widget "${widget.title}" shows rich text`,
            result: {
              widget: widgetSummary,
              data: { markdown: configuration.body?.markdown ?? null },
            },
          };
        case WidgetConfigurationType.IFRAME:
          return {
            success: true,
            message: `Widget "${widget.title}" embeds ${configuration.url}`,
            result: { widget: widgetSummary, data: { url: configuration.url } },
          };
      }

      if ('viewId' in configuration && isDefined(configuration.viewId)) {
        return {
          success: true,
          message: `Widget "${widget.title}" lists the records of a view: call get_view_query_parameters with this viewId, then find_records.`,
          result: {
            widget: widgetSummary,
            data: { viewId: configuration.viewId },
          },
        };
      }

      if (!isDefined(widget.objectMetadataId)) {
        return {
          success: false,
          message: `Widget "${widget.title}" (${configuration.configurationType}) has no data to read; use get_page_layout_widget for its configuration.`,
          error: 'WIDGET_HAS_NO_DATA',
        };
      }

      const chartDataParams = {
        workspaceId,
        objectMetadataId: widget.objectMetadataId,
        widgetId: widget.id,
        authContext,
        locale: locale ?? SOURCE_LOCALE,
      };

      switch (configuration.configurationType) {
        case WidgetConfigurationType.AGGREGATE_CHART: {
          const data =
            await this.aggregateChartDataService.getAggregateChartData({
              ...chartDataParams,
              configuration,
            });

          return {
            success: true,
            message: `Widget "${widget.title}" shows ${data.value}`,
            result: { widget: widgetSummary, data },
          };
        }
        case WidgetConfigurationType.BAR_CHART: {
          const barChartData = await this.barChartDataService.getBarChartData({
            ...chartDataParams,
            configuration,
          });

          return {
            success: true,
            message: `Widget "${widget.title}" shows ${barChartData.data.length} bar(s)`,
            result: {
              widget: widgetSummary,
              data: omit(barChartData, CHART_DISPLAY_SETTINGS),
            },
          };
        }
        case WidgetConfigurationType.LINE_CHART: {
          const lineChartData =
            await this.lineChartDataService.getLineChartData({
              ...chartDataParams,
              configuration,
            });

          return {
            success: true,
            message: `Widget "${widget.title}" shows ${lineChartData.series.length} line(s)`,
            result: {
              widget: widgetSummary,
              data: omit(lineChartData, CHART_DISPLAY_SETTINGS),
            },
          };
        }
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

          return {
            success: true,
            message: `Widget "${widget.title}" shows ${data.length} slice(s)`,
            result: {
              widget: widgetSummary,
              data: { data, total, hasTooManyGroups },
            },
          };
        }
        default:
          return {
            success: false,
            message: `Widget "${widget.title}" (${configuration.configurationType}) has no data to read; use get_page_layout_widget for its configuration.`,
            error: 'WIDGET_HAS_NO_DATA',
          };
      }
    } catch (error) {
      const errorMessage = getToolExecutionErrorMessage(error);

      return {
        success: false,
        message: `Failed to read widget data: ${errorMessage}`,
        error: errorMessage,
      };
    }
  }
}
