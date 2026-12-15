import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import {
  createTestDashboardWithGraphQL,
  destroyDashboardWithGraphQL,
  findDeletedDashboardWithGraphQL,
  restoreDashboardWithGraphQL,
} from 'test/integration/metadata/suites/dashboard/utils/dashboard-graphql.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { PageLayoutType } from 'twenty-shared/types';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

type SavedPageLayout = {
  id: string;
  name: string;
  dashboardId: string;
  tabs: {
    id: string;
    title: string;
    icon: string | null;
    widgets: {
      id: string;
      title: string;
      configuration: Record<string, unknown>;
    }[];
  }[];
};

type SavePlan = {
  dryRun: true;
  changes: Record<'tabs' | 'widgets', Record<string, string[]>>;
};

type WidgetData = {
  widget: { id: string; configuration: { configurationType: string } };
  data: Record<string, unknown>;
};

type DuplicatedPageLayout = {
  id: string;
  dashboardId: string;
  name: string;
};

const gridPosition = ({ row, column }: { row: number; column: number }) => ({
  layoutMode: 'GRID',
  row,
  column,
  rowSpan: 2,
  columnSpan: 4,
});

// Generic record tools are listed directly in MCP, not reached through execute_tool
const callListedTool = async <TResult = object>({
  toolName,
  toolArguments,
}: {
  toolName: string;
  toolArguments: Record<string, unknown>;
}): Promise<ToolOutput<TResult>> => {
  const { content } = await callMcpTool({
    toolName,
    toolArguments,
    token: API_KEY_ACCESS_TOKEN,
  });

  return JSON.parse(content[0].text) as ToolOutput<TResult>;
};

describe('MCP dashboard tools (integration)', () => {
  const dashboardIds: string[] = [];

  afterAll(async () => {
    for (const dashboardId of dashboardIds) {
      await destroyDashboardWithGraphQL(dashboardId);
    }
  });

  it('should duplicate a dashboard with its own copy of the page layout', async () => {
    const { data } = await createOnePageLayout({
      expectToFail: false,
      input: { name: 'MCP duplicate source', type: PageLayoutType.DASHBOARD },
    });
    const sourcePageLayoutId = data.createPageLayout.id;
    const source = await createTestDashboardWithGraphQL({
      title: 'Pipeline review',
      pageLayoutId: sourcePageLayoutId,
    });

    dashboardIds.push(source.id);

    const output = await executeToolThroughMcp<DuplicatedPageLayout>({
      toolName: 'duplicate_page_layout',
      toolArguments: { id: source.id },
    });

    expect(output.success).toBe(true);

    const copy = output.result;

    jestExpectToBeDefined(copy);
    dashboardIds.push(copy.dashboardId);

    expect(copy.dashboardId).not.toBe(source.id);
    expect(copy.name).toBe('Pipeline review (Copy)');
    expect(copy.id).not.toBe(sourcePageLayoutId);
  });

  it('should report a dashboard that does not exist', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'duplicate_page_layout',
      toolArguments: { id: '20202020-0000-4000-8000-000000000000' },
    });

    expect(output.success).toBe(false);
  });

  describe('created with several tabs', () => {
    let dashboard: SavedPageLayout;

    const findWidgetId = (title: string) => {
      const widget = dashboard.tabs
        .flatMap((tab) => tab.widgets)
        .find((widget) => widget.title === title);

      jestExpectToBeDefined(widget);

      return widget.id;
    };

    beforeAll(async () => {
      const output = await executeToolThroughMcp<SavedPageLayout>({
        toolName: 'save_page_layout',
        toolArguments: {
          name: 'MCP widget data',
          tabs: [
            {
              title: 'Overview',
              icon: 'IconChartBar',
              widgets: [
                {
                  title: 'Companies',
                  type: 'GRAPH',
                  objectName: 'company',
                  position: {
                    layoutMode: 'GRID',
                    row: 0,
                    column: 0,
                    rowSpan: 2,
                    columnSpan: 4,
                  },
                  configuration: {
                    configurationType: 'AGGREGATE_CHART',
                    aggregateFieldName: 'id',
                    aggregateOperation: 'COUNT',
                  },
                },
                {
                  title: 'First company',
                  type: 'GRAPH',
                  objectName: 'company',
                  position: {
                    layoutMode: 'GRID',
                    row: 0,
                    column: 4,
                    rowSpan: 2,
                    columnSpan: 4,
                  },
                  configuration: {
                    configurationType: 'AGGREGATE_CHART',
                    aggregateFieldName: 'createdAt',
                    aggregateOperation: 'MIN',
                  },
                },
                {
                  title: 'Opportunities by stage',
                  type: 'GRAPH',
                  objectName: 'opportunity',
                  position: {
                    layoutMode: 'GRID',
                    row: 2,
                    column: 0,
                    rowSpan: 6,
                    columnSpan: 6,
                  },
                  configuration: {
                    configurationType: 'PIE_CHART',
                    aggregateFieldName: 'id',
                    aggregateOperation: 'COUNT',
                    groupByFieldName: 'stage',
                  },
                },
              ],
            },
            {
              title: 'Notes',
              widgets: [
                {
                  title: 'Summary',
                  type: 'STANDALONE_RICH_TEXT',
                  position: {
                    layoutMode: 'GRID',
                    row: 0,
                    column: 0,
                    rowSpan: 4,
                    columnSpan: 12,
                  },
                  configuration: {
                    configurationType: 'STANDALONE_RICH_TEXT',
                    body: { markdown: '## Weekly summary' },
                  },
                },
              ],
            },
          ],
        },
      });

      expect(output.error).toBeUndefined();
      expect(output.success).toBe(true);
      jestExpectToBeDefined(output.result);
      dashboard = output.result;
      dashboardIds.push(dashboard.dashboardId);
    });

    it('should create every tab in order with its widgets', () => {
      expect(dashboard.tabs.map(({ title }) => title)).toEqual([
        'Overview',
        'Notes',
      ]);
      expect(dashboard.tabs.map(({ widgets }) => widgets.length)).toEqual([
        3, 1,
      ]);
    });

    it('should store each tab with its icon', async () => {
      const output = await executeToolThroughMcp<{
        name: string;
        dashboardId: string;
        tabs: { title: string; icon: string | null }[];
      }>({
        toolName: 'get_page_layout',
        toolArguments: { id: dashboard.dashboardId },
      });

      expect(output.success).toBe(true);
      jestExpectToBeDefined(output.result);
      expect(output.result).toMatchObject({
        name: 'MCP widget data',
        dashboardId: dashboard.dashboardId,
      });
      expect(
        output.result.tabs.map(({ title, icon }) => ({ title, icon })),
      ).toEqual([
        { title: 'Overview', icon: 'IconChartBar' },
        { title: 'Notes', icon: null },
      ]);
    });

    it('should list the dashboard under its title', async () => {
      const output = await executeToolThroughMcp<{
        pageLayouts: { name: string; dashboardId?: string }[];
      }>({
        toolName: 'list_page_layouts',
        toolArguments: { type: 'DASHBOARD' },
      });

      expect(output.success).toBe(true);
      expect(output.result?.pageLayouts).toContainEqual(
        expect.objectContaining({
          name: 'MCP widget data',
          dashboardId: dashboard.dashboardId,
        }),
      );
    });

    it('should read a KPI widget value as the app computes it', async () => {
      const companies = await callListedTool<{ count: number | string }>({
        toolName: 'find_records',
        toolArguments: { objectName: 'company', select: ['id'], limit: 1 },
      });

      expect(companies.error).toBeUndefined();
      jestExpectToBeDefined(companies.result);

      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_widget_data',
        toolArguments: { widgetId: findWidgetId('Companies') },
      });

      expect(output.success).toBe(true);
      expect(output.result?.data).toEqual({
        value: Number(companies.result.count),
      });
    });

    it('should read the earliest date of a KPI widget as a date', async () => {
      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_widget_data',
        toolArguments: { widgetId: findWidgetId('First company') },
      });

      expect(output.success).toBe(true);

      const value = output.result?.data.value;

      expect(typeof value).toBe('string');
      expect(Number.isNaN(Date.parse(value as string))).toBe(false);
    });

    it('should read the slices of a pie chart widget', async () => {
      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_widget_data',
        toolArguments: { widgetId: findWidgetId('Opportunities by stage') },
      });

      expect(output.success).toBe(true);
      expect(output.result?.widget.configuration.configurationType).toBe(
        'PIE_CHART',
      );
      expect(Array.isArray(output.result?.data.data)).toBe(true);

      const opportunities = await callListedTool<{ count: number | string }>({
        toolName: 'find_records',
        toolArguments: { objectName: 'opportunity', select: ['id'], limit: 1 },
      });

      jestExpectToBeDefined(opportunities.result);
      expect(output.result?.data.total).toBe(
        Number(opportunities.result.count),
      );
    });

    it('should read the markdown of a rich text widget', async () => {
      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_widget_data',
        toolArguments: { widgetId: findWidgetId('Summary') },
      });

      expect(output.success).toBe(true);
      expect(output.result?.data).toEqual({ markdown: '## Weekly summary' });
    });

    it('should compute an unsaved chart without saving it', async () => {
      const companies = await callListedTool<{ count: number | string }>({
        toolName: 'find_records',
        toolArguments: { objectName: 'company', select: ['id'], limit: 1 },
      });

      jestExpectToBeDefined(companies.result);

      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_widget_data',
        toolArguments: {
          widget: {
            objectName: 'company',
            configuration: {
              configurationType: 'AGGREGATE_CHART',
              aggregateFieldName: 'id',
              aggregateOperation: 'COUNT',
            },
          },
        },
      });

      expect(output.error).toBeUndefined();
      expect(output.result?.data).toEqual({
        value: Number(companies.result.count),
      });
    });

    it('should report a widget that does not exist', async () => {
      expect(
        await executeToolThroughMcp({
          toolName: 'get_widget_data',
          toolArguments: { widgetId: '20202020-ffff-4d02-bf25-6aeccf7ea419' },
        }),
      ).toMatchObject({ success: false });
    });
  });

  describe('edited with save_page_layout', () => {
    let dashboard: SavedPageLayout;

    const savePageLayout = async (toolArguments: Record<string, unknown>) =>
      executeToolThroughMcp<SavedPageLayout>({
        toolName: 'save_page_layout',
        toolArguments: { id: dashboard.id, ...toolArguments },
      });

    beforeAll(async () => {
      const output = await executeToolThroughMcp<SavedPageLayout>({
        toolName: 'save_page_layout',
        toolArguments: {
          name: 'MCP save page layout',
          tabs: [
            {
              title: 'Overview',
              widgets: [
                {
                  title: 'Deals by stage',
                  type: 'GRAPH',
                  objectName: 'opportunity',
                  position: gridPosition({ row: 0, column: 0 }),
                  configuration: {
                    configurationType: 'BAR_CHART',
                    aggregateFieldName: 'id',
                    aggregateOperation: 'COUNT',
                    primaryAxisGroupByFieldName: 'stage',
                    layout: 'VERTICAL',
                  },
                },
                {
                  title: 'Notes',
                  type: 'STANDALONE_RICH_TEXT',
                  position: gridPosition({ row: 0, column: 4 }),
                  configuration: {
                    configurationType: 'STANDALONE_RICH_TEXT',
                    body: { markdown: 'Draft' },
                  },
                },
              ],
            },
          ],
        },
      });

      expect(output.error).toBeUndefined();
      jestExpectToBeDefined(output.result);
      dashboard = output.result;
      dashboardIds.push(dashboard.dashboardId);
    });

    it('should change one configuration key and keep the others', async () => {
      const [chart] = dashboard.tabs[0].widgets;
      const output = await savePageLayout({
        tabs: [
          {
            id: dashboard.tabs[0].id,
            widgets: [
              {
                id: chart.id,
                configuration: {
                  configurationType: 'BAR_CHART',
                  layout: 'HORIZONTAL',
                },
              },
              { id: dashboard.tabs[0].widgets[1].id },
            ],
          },
        ],
      });

      expect(output.error).toBeUndefined();
      expect(
        output.result?.tabs[0].widgets.find(({ id }) => id === chart.id)
          ?.configuration,
      ).toMatchObject({
        layout: 'HORIZONTAL',
        aggregateOperation: 'COUNT',
        primaryAxisGroupByFieldName: 'stage',
      });
    });

    it('should report a configuration left incomplete', async () => {
      const output = await savePageLayout({
        tabs: [
          {
            id: dashboard.tabs[0].id,
            widgets: [
              {
                title: 'Incomplete',
                type: 'GRAPH',
                objectName: 'opportunity',
                position: gridPosition({ row: 4, column: 0 }),
                configuration: { configurationType: 'PIE_CHART' },
              },
            ],
          },
        ],
      });

      expect(output.success).toBe(false);
      expect(output.error).toContain('aggregateOperation');
    });

    it('should plan a change without saving it on a dry run', async () => {
      const output = await executeToolThroughMcp<SavePlan>({
        toolName: 'save_page_layout',
        toolArguments: {
          id: dashboard.dashboardId,
          dryRun: true,
          tabs: [
            { id: dashboard.tabs[0].id, widgets: [] },
            { title: 'Details' },
          ],
        },
      });

      expect(output.error).toBeUndefined();
      expect(output.result?.changes.tabs.created).toEqual(['Details']);
      expect(output.result?.changes.widgets.removed).toEqual(
        expect.arrayContaining(['Deals by stage', 'Notes']),
      );

      const pageLayout = await executeToolThroughMcp<SavedPageLayout>({
        toolName: 'get_page_layout',
        toolArguments: { id: dashboard.id },
      });

      expect(pageLayout.result?.tabs).toHaveLength(1);
      expect(pageLayout.result?.tabs[0].widgets).toHaveLength(2);
    });

    it('should rename the dashboard, add a tab and remove a widget', async () => {
      const output = await savePageLayout({
        name: 'MCP save page layout renamed',
        tabs: [
          {
            id: dashboard.tabs[0].id,
            widgets: [{ id: dashboard.tabs[0].widgets[0].id }],
          },
          { title: 'Details', icon: 'IconList' },
        ],
      });

      expect(output.error).toBeUndefined();
      expect(output.result).toMatchObject({
        name: 'MCP save page layout renamed',
        dashboardId: dashboard.dashboardId,
      });
      expect(
        output.result?.tabs.map(({ title, icon, widgets }) => ({
          title,
          icon,
          widgetCount: widgets.length,
        })),
      ).toEqual([
        { title: 'Overview', icon: null, widgetCount: 1 },
        { title: 'Details', icon: 'IconList', widgetCount: 0 },
      ]);
    });

    it('should move a dashboard to the trash with delete_page_layout', async () => {
      const output = await executeToolThroughMcp({
        toolName: 'delete_page_layout',
        toolArguments: { id: dashboard.id },
      });

      expect(output.error).toBeUndefined();

      const listed = await executeToolThroughMcp<{
        pageLayouts: { dashboardId?: string }[];
      }>({
        toolName: 'list_page_layouts',
        toolArguments: { type: 'DASHBOARD' },
      });

      expect(listed.result?.pageLayouts).not.toContainEqual(
        expect.objectContaining({ dashboardId: dashboard.dashboardId }),
      );

      expect(
        await findDeletedDashboardWithGraphQL(dashboard.dashboardId),
      ).toMatchObject({ id: dashboard.dashboardId });
      await restoreDashboardWithGraphQL(dashboard.dashboardId);
    });
  });
});
