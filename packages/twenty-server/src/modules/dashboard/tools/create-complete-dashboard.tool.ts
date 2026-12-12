import { ToolCategory } from 'twenty-shared/ai';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';

import { type CreatePageLayoutWidgetInput } from 'src/engine/metadata-modules/page-layout-widget/dtos/inputs/create-page-layout-widget.input';
import { PageLayoutType } from 'twenty-shared/types';
import {
  widgetGridPositionSchema,
  widgetConfigurationSchema,
  widgetTypeSchema,
} from 'src/engine/metadata-modules/page-layout/tools/schemas/widget.schema';
import { PageLayoutToolService } from 'src/engine/metadata-modules/page-layout/tools/services/page-layout-tool.service';
import { RecordPositionService } from 'src/engine/core-modules/record-position/services/record-position.service';
import { DefineTool } from 'src/engine/core-modules/tool-provider/decorators/define-tool.decorator';
import { BaseTool } from 'src/engine/core-modules/tool-provider/interfaces/base-tool.interface';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolExecuteArgs } from 'src/engine/core-modules/tool-provider/types/tool-execute-args.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { PageLayoutTabService } from 'src/engine/metadata-modules/page-layout-tab/services/page-layout-tab.service';
import { PageLayoutWidgetService } from 'src/engine/metadata-modules/page-layout-widget/services/page-layout-widget.service';
import { PageLayoutService } from 'src/engine/metadata-modules/page-layout/services/page-layout.service';
import { PAGE_LAYOUT_TOOL_ACCESS_POLICY } from 'src/engine/metadata-modules/page-layout/tools/constants/page-layout-tool-access-policy.constant';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { resolveWidgetFieldNamesToIds } from 'src/engine/metadata-modules/page-layout/tools/utils/resolve-widget-field-names-to-metadata-ids.util';

const widgetSchema = z.strictObject({
  title: z.string().describe('Widget title displayed in the header'),
  type: widgetTypeSchema.describe('Widget type'),
  position: widgetGridPositionSchema.describe('Position in 12-column grid'),
  objectMetadataId: z
    .uuid()
    .optional()
    .describe(
      'For GRAPH and RECORD_TABLE widgets: UUID of the object to aggregate or display. Provide this or objectName.',
    ),
  objectName: z
    .string()
    .optional()
    .describe(
      'For GRAPH and RECORD_TABLE widgets: object name, singular or plural (e.g. "opportunity"). Resolved to a UUID — alternative to objectMetadataId.',
    ),
  configuration: widgetConfigurationSchema,
});

const tabSchema = z.strictObject({
  title: z.string().trim().min(1).describe('Tab title'),
  icon: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe('Tab icon, for example IconChartBar'),
  widgets: z
    .array(widgetSchema)
    .optional()
    .default([])
    .describe('Widgets on this tab'),
});

const createCompleteDashboardSchema = z.strictObject({
  title: z.string().describe('Dashboard title'),
  tabs: z
    .array(tabSchema)
    .min(1)
    .optional()
    .default([{ title: 'Main', widgets: [] }])
    .describe(
      'Tabs in display order, each with its widgets. Defaults to one empty "Main" tab.',
    ),
});

type DashboardRecordContext = Pick<ToolContext, 'workspaceId' | 'authContext'>;

@DefineTool({
  name: 'create_complete_dashboard',
  description: `Create a dashboard with all its tabs and widgets in one call. Use several tabs for an overview plus detail pages; the first tab opens by default.

OBJECT & FIELD REFERENCES: You can reference the object and fields by NAME instead of UUID. Use objectName (e.g. "opportunity") on the widget and the *FieldName variants in configuration (aggregateFieldName, primaryAxisGroupByFieldName, secondaryAxisGroupByFieldName, groupByFieldName). They are resolved to UUIDs server-side, so you usually do NOT need list_objects / list_fields first. UUID variants (objectMetadataId, *FieldMetadataId) still work and take precedence when both are given.

GRID SYSTEM:
- 12 columns (0-11), rows start at 0
- Full width: columnSpan: 12, Half: columnSpan: 6, Third: columnSpan: 4
- Row spans: 2-4 (KPI), 6-8 (charts)

WIDGET TYPES:

1. GRAPH with configurationType "AGGREGATE_CHART" (KPI number):
   - Requires: objectMetadataId, configuration.configurationType, configuration.aggregateFieldMetadataId, configuration.aggregateOperation
   - Example: { type: "GRAPH", objectMetadataId: "<opportunity-object-uuid>", configuration: { configurationType: "AGGREGATE_CHART", aggregateFieldMetadataId: "<amount-field-uuid>", aggregateOperation: "SUM" } }

2. GRAPH with configurationType "BAR_CHART":
   - Additional required: configuration.primaryAxisGroupByFieldMetadataId, configuration.layout ("VERTICAL" or "HORIZONTAL")
   - When grouping by a RELATION field (e.g. owner, company), omit primaryAxisGroupBySubFieldName to group by the related record itself, labelled with its display name. Provide a subfield (e.g. "name", "email") only to group by that specific attribute instead. Composite fields (e.g. address) always require a subfield (e.g. "addressCity").
   - Example (simple field): { type: "GRAPH", objectMetadataId: "<opportunity-object-uuid>", configuration: { configurationType: "BAR_CHART", aggregateFieldMetadataId: "<amount-field-uuid>", aggregateOperation: "COUNT", primaryAxisGroupByFieldMetadataId: "<stage-field-uuid>", layout: "VERTICAL" } }
   - Example (relation field): { type: "GRAPH", objectMetadataId: "<opportunity-object-uuid>", configuration: { configurationType: "BAR_CHART", aggregateFieldMetadataId: "<amount-field-uuid>", aggregateOperation: "SUM", primaryAxisGroupByFieldMetadataId: "<company-field-uuid>", layout: "VERTICAL" } }

3. GRAPH with configurationType "LINE_CHART":
   - Additional required: configuration.primaryAxisGroupByFieldMetadataId
   - Example: { type: "GRAPH", objectMetadataId: "<opportunity-object-uuid>", configuration: { configurationType: "LINE_CHART", aggregateFieldMetadataId: "<amount-field-uuid>", aggregateOperation: "SUM", primaryAxisGroupByFieldMetadataId: "<created-date-field-uuid>" } }

4. GRAPH with configurationType "PIE_CHART":
   - Additional required: configuration.groupByFieldMetadataId (note: different field name!)
   - Example: { type: "GRAPH", objectMetadataId: "<opportunity-object-uuid>", configuration: { configurationType: "PIE_CHART", aggregateFieldMetadataId: "<id-field-uuid>", aggregateOperation: "COUNT", groupByFieldMetadataId: "<stage-field-uuid>" } }

CHART FILTERS (AGGREGATE_CHART, BAR_CHART, LINE_CHART, PIE_CHART):
- Add configuration.filter to restrict which records feed the chart. All filtered fields must belong to the widget object.
- Reference filter fields by name (fieldName) or UUID (fieldMetadataId).
- Shape: { filter: { recordFilters: [{ fieldName, operand, value, subFieldName? }] } }. Multiple rules are ANDed; use recordFilterGroups with logicalOperator AND/OR for advanced logic.
- Relative dates: operand "IS_RELATIVE" with value like "PAST_7_DAY", "THIS_1_MONTH", "NEXT_3_WEEK" (DIRECTION_AMOUNT_UNIT; DIRECTION=PAST|THIS|NEXT, UNIT=DAY|WEEK|MONTH|QUARTER|YEAR). Use IS_IN_PAST/IS_IN_FUTURE/IS_TODAY (no value) for open-ended ranges.
- SELECT/MULTI_SELECT/RELATION values are JSON array strings, e.g. '["WON"]'. CURRENCY value is the major unit with subFieldName "amountMicros".
- Example (won opportunities created in the last 30 days): { type: "GRAPH", objectName: "opportunity", configuration: { configurationType: "AGGREGATE_CHART", aggregateFieldName: "amount", aggregateOperation: "SUM", filter: { recordFilters: [{ fieldName: "stage", operand: "IS", value: "[\\"WON\\"]" }, { fieldName: "createdAt", operand: "IS_RELATIVE", value: "PAST_30_DAY" }] } } }

5. IFRAME: { type: "IFRAME", configuration: { configurationType: "IFRAME", url: "https://..." } }

6. STANDALONE_RICH_TEXT: { type: "STANDALONE_RICH_TEXT", configuration: { configurationType: "STANDALONE_RICH_TEXT", body: { ... } } }

7. RECORD_TABLE: displays a live, filterable record list directly on the dashboard.
   - IMPORTANT: you MUST create a dedicated view for the widget BEFORE creating the widget. Use create_view to create a new TABLE_WIDGET view for the object, then pass its ID as viewId. Never reuse an existing index-page view and never use plain TABLE/KANBAN/CALENDAR types for widget-backing views — non-widget view types leak into record index view pickers.
   - Requires: objectMetadataId (top-level, UUID of the object to display) AND configuration.viewId (UUID of the dedicated view you just created)
   - configuration.configurationType must be "RECORD_TABLE"
   - Recommended size: rowSpan 8-10, columnSpan 12 (full width)
   - Workflow: (1) call create_view with the appropriate *_WIDGET type (TABLE_WIDGET for a table, KANBAN_WIDGET for a board, LIST_WIDGET for a list, CALENDAR_WIDGET for a calendar — kanban requires mainGroupByFieldName, calendar requires calendarFieldName) → get the viewId, (2) call create_view_fields to add visible columns to that view, (3) create the widget with that viewId
   - The widget renders according to its view type: TABLE_WIDGET renders a table, KANBAN_WIDGET a board (requires mainGroupByFieldName pointing at a SELECT or many-to-one relation field), LIST_WIDGET a list, CALENDAR_WIDGET a calendar (requires a date calendar field)
   - Example: { type: "RECORD_TABLE", objectMetadataId: "<object-uuid>", configuration: { configurationType: "RECORD_TABLE", viewId: "<dedicated-view-uuid>" } }

AGGREGATION OPERATIONS: COUNT, SUM, AVG, MIN, MAX, COUNT_EMPTY, COUNT_NOT_EMPTY`,
  category: ToolCategory.PAGE_LAYOUT,
  accessPolicy: PAGE_LAYOUT_TOOL_ACCESS_POLICY,
  icon: 'IconAppWindow',
})
export class CreateCompleteDashboardTool extends BaseTool<
  typeof createCompleteDashboardSchema
> {
  readonly inputSchema = createCompleteDashboardSchema;

  constructor(
    private readonly pageLayoutToolService: PageLayoutToolService,
    private readonly pageLayoutService: PageLayoutService,
    private readonly pageLayoutTabService: PageLayoutTabService,
    private readonly pageLayoutWidgetService: PageLayoutWidgetService,
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    private readonly recordPositionService: RecordPositionService,
  ) {
    super();
  }

  async execute({
    input: parameters,
    context: toolContext,
  }: ToolExecuteArgs<
    typeof createCompleteDashboardSchema
  >): Promise<ToolOutput> {
    const context = {
      workspaceId: toolContext.workspaceId,
      callingApplication: toolContext.application,
      workspaceCustomApplicationId:
        toolContext.authContext?.workspace.workspaceCustomApplicationId ??
        undefined,
      authContext: toolContext.authContext,
    };

    try {
      const tabs = parameters.tabs ?? [{ title: 'Main', widgets: [] }];
      const hasWidgets = tabs.some((tab) => (tab.widgets ?? []).length > 0);
      const identifierMaps = hasWidgets
        ? await this.pageLayoutToolService.computePageLayoutIdentifierMaps(
            context,
          )
        : null;
      const pageLayout = await this.pageLayoutService.create({
        createPageLayoutInput: {
          name: parameters.title,
          type: PageLayoutType.DASHBOARD,
        },
        workspaceId: context.workspaceId,
      });

      const createdTabs = [];
      const widgetErrors = [];

      for (const [tabIndex, tab] of tabs.entries()) {
        const pageLayoutTab = await this.pageLayoutTabService.create({
          createPageLayoutTabInput: {
            title: tab.title,
            icon: tab.icon,
            pageLayoutId: pageLayout.id,
            position: tabIndex,
          },
          workspaceId: context.workspaceId,
        });

        const createdWidgets = [];

        for (const widget of tab.widgets ?? []) {
          try {
            await this.pageLayoutToolService.assertWidgetAvailableOnPageLayoutOrThrow(
              {
                configuration: widget.configuration,
                pageLayoutTabId: pageLayoutTab.id,
                position: widget.position,
                context,
              },
            );

            const widgetWithMetadataIds = identifierMaps
              ? resolveWidgetFieldNamesToIds(widget, identifierMaps)
              : widget;

            const createdWidget = await this.pageLayoutWidgetService.create({
              input: {
                ...widgetWithMetadataIds,
                pageLayoutTabId: pageLayoutTab.id,
              } as CreatePageLayoutWidgetInput,
              workspaceId: context.workspaceId,
            });

            createdWidgets.push({
              id: createdWidget.id,
              title: createdWidget.title,
              type: createdWidget.type,
            });
          } catch (widgetError) {
            widgetErrors.push({
              tabTitle: tab.title,
              title: widget.title,
              error: widgetError.message,
            });
          }
        }

        createdTabs.push({
          id: pageLayoutTab.id,
          title: pageLayoutTab.title,
          widgets: createdWidgets,
        });
      }

      const dashboardId = await this.createDashboardRecordOrRollBackLayout({
        context,
        title: parameters.title,
        pageLayoutId: pageLayout.id,
      });

      const result = {
        dashboardId,
        pageLayoutId: pageLayout.id,
        title: parameters.title,
        tabs: createdTabs,
      };
      const widgetCount = createdTabs.reduce(
        (count, tab) => count + tab.widgets.length,
        0,
      );

      if (widgetErrors.length > 0) {
        // widgetErrors sits beside the ToolOutput fields, so it cannot be returned as a literal
        const partialOutput = {
          success: true,
          message: `Dashboard created with ${widgetCount} widgets. ${widgetErrors.length} widget(s) failed.`,
          result,
          widgetErrors,
        };

        return partialOutput;
      }

      return {
        success: true,
        message: `Dashboard "${parameters.title}" created with ${createdTabs.length} tab(s) and ${widgetCount} widgets`,
        result,
      };
    } catch (error) {
      return {
        success: false,
        message: `Failed to create dashboard: ${error.message}`,
        error: error.message,
      };
    }
  }

  private async createDashboardRecordOrRollBackLayout({
    context,
    title,
    pageLayoutId,
  }: {
    context: DashboardRecordContext;
    title: string;
    pageLayoutId: string;
  }): Promise<string> {
    try {
      return await this.createDashboardRecord({ context, title, pageLayoutId });
    } catch (error) {
      await this.pageLayoutService
        .destroy({
          id: pageLayoutId,
          workspaceId: context.workspaceId,
          isLinkedDashboardAlreadyDestroyed: true,
        })
        .catch(() => undefined);

      throw error;
    }
  }

  private async createDashboardRecord({
    context,
    title,
    pageLayoutId,
  }: {
    context: DashboardRecordContext;
    title: string;
    pageLayoutId: string;
  }): Promise<string> {
    return this.workspaceOrmManager.executeInWorkspaceContext(async () => {
      const dashboardRepository =
        this.workspaceOrmManager.getRepository('dashboard');

      const position = await this.recordPositionService.buildRecordPosition({
        value: 'first',
        objectMetadata: { isCustom: false, nameSingular: 'dashboard' },
        workspaceId: context.workspaceId,
      });

      const dashboard = { id: uuidv4(), title, pageLayoutId, position };

      await dashboardRepository.insert(dashboard);

      return dashboard.id;
    }, context.authContext);
  }
}
