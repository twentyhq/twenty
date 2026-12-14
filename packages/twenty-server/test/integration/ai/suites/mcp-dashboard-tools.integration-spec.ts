import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import { callMcpTool } from 'test/integration/graphql/suites/application-role-intersection/utils/call-mcp-tool.util';
import {
  createTestDashboardWithGraphQL,
  destroyDashboardWithGraphQL,
  findDashboardWithGraphQL,
} from 'test/integration/metadata/suites/dashboard/utils/dashboard-graphql.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { PageLayoutType } from 'twenty-shared/types';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

type CreatedDashboard = {
  dashboardId: string;
  pageLayoutId: string;
  tabs: {
    id: string;
    title: string;
    widgets: { id: string; title: string }[];
  }[];
};

type WidgetData = {
  widget: { id: string; configurationType: string };
  data: Record<string, unknown>;
};

type DuplicatedDashboard = {
  id: string;
  title: string | null;
  pageLayoutId: string | null;
};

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

    const output = await executeToolThroughMcp<DuplicatedDashboard>({
      toolName: 'duplicate_dashboard',
      toolArguments: { id: source.id },
    });

    expect(output.success).toBe(true);

    const copy = output.result;

    jestExpectToBeDefined(copy);
    dashboardIds.push(copy.id);

    expect(copy.id).not.toBe(source.id);
    expect(copy.title).toBe('Pipeline review (Copy)');
    jestExpectToBeDefined(copy.pageLayoutId);
    expect(copy.pageLayoutId).not.toBe(sourcePageLayoutId);
  });

  it('should report a dashboard that does not exist', async () => {
    const output = await executeToolThroughMcp({
      toolName: 'duplicate_dashboard',
      toolArguments: { id: '20202020-0000-4000-8000-000000000000' },
    });

    expect(output.success).toBe(false);
  });

  describe('created with several tabs', () => {
    let dashboard: CreatedDashboard;

    const findWidgetId = (title: string) => {
      const widget = dashboard.tabs
        .flatMap((tab) => tab.widgets)
        .find((widget) => widget.title === title);

      jestExpectToBeDefined(widget);

      return widget.id;
    };

    beforeAll(async () => {
      const output = await executeToolThroughMcp<CreatedDashboard>({
        toolName: 'create_complete_dashboard',
        toolArguments: {
          title: 'MCP widget data',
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
        layout: { tabs: { title: string; icon: string | null }[] };
      }>({
        toolName: 'get_dashboard',
        toolArguments: { id: dashboard.dashboardId },
      });

      expect(output.success).toBe(true);
      jestExpectToBeDefined(output.result);
      expect(
        output.result.layout.tabs.map(({ title, icon }) => ({ title, icon })),
      ).toEqual([
        { title: 'Overview', icon: 'IconChartBar' },
        { title: 'Notes', icon: null },
      ]);
    });

    it('should read a KPI widget value as the app computes it', async () => {
      const companies = await callListedTool<{ count: number | string }>({
        toolName: 'find_records',
        toolArguments: { objectName: 'company', select: ['id'], limit: 1 },
      });

      expect(companies.error).toBeUndefined();
      jestExpectToBeDefined(companies.result);

      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_page_layout_widget_data',
        toolArguments: { id: findWidgetId('Companies') },
      });

      expect(output.success).toBe(true);
      expect(output.result?.data).toEqual({
        value: Number(companies.result.count),
      });
    });

    it('should read the earliest date of a KPI widget as a date', async () => {
      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_page_layout_widget_data',
        toolArguments: { id: findWidgetId('First company') },
      });

      expect(output.success).toBe(true);

      const value = output.result?.data.value;

      expect(typeof value).toBe('string');
      expect(Number.isNaN(Date.parse(value as string))).toBe(false);
    });

    it('should read the slices of a pie chart widget', async () => {
      const output = await executeToolThroughMcp<WidgetData>({
        toolName: 'get_page_layout_widget_data',
        toolArguments: { id: findWidgetId('Opportunities by stage') },
      });

      expect(output.success).toBe(true);
      expect(output.result?.widget.configurationType).toBe('PIE_CHART');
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
        toolName: 'get_page_layout_widget_data',
        toolArguments: { id: findWidgetId('Summary') },
      });

      expect(output.success).toBe(true);
      expect(output.result?.data).toEqual({ markdown: '## Weekly summary' });
    });

    it('should delete a tab but keep the last active one', async () => {
      const [overviewTab, notesTab] = dashboard.tabs;

      const deleted = await executeToolThroughMcp({
        toolName: 'delete_page_layout_tab',
        toolArguments: { id: notesTab.id },
      });

      expect(deleted.error).toBeUndefined();
      expect(deleted.success).toBe(true);

      const refused = await executeToolThroughMcp({
        toolName: 'delete_page_layout_tab',
        toolArguments: { id: overviewTab.id },
      });

      expect(refused.success).toBe(false);
      expect(refused.error).toContain('at least one active tab');
    });

    it('should report a dashboard to rename or delete that does not exist', async () => {
      const missingDashboardId = '20202020-ffff-4d02-bf25-6aeccf7ea419';

      for (const { toolName, toolArguments } of [
        {
          toolName: 'update_dashboard',
          toolArguments: { id: missingDashboardId, title: 'Missing' },
        },
        {
          toolName: 'delete_dashboard',
          toolArguments: { id: missingDashboardId },
        },
      ]) {
        expect(
          await executeToolThroughMcp({ toolName, toolArguments }),
        ).toMatchObject({ success: false, error: 'DASHBOARD_NOT_FOUND' });
      }
    });

    it('should rename and delete the dashboard', async () => {
      const renamed = await executeToolThroughMcp({
        toolName: 'update_dashboard',
        toolArguments: {
          id: dashboard.dashboardId,
          title: ' MCP widget data (renamed) ',
        },
      });

      expect(renamed.error).toBeUndefined();
      expect(
        (await findDashboardWithGraphQL(dashboard.dashboardId))?.title,
      ).toBe('MCP widget data (renamed)');

      const deleted = await executeToolThroughMcp({
        toolName: 'delete_dashboard',
        toolArguments: { id: dashboard.dashboardId },
      });

      expect(deleted.error).toBeUndefined();
      expect(await findDashboardWithGraphQL(dashboard.dashboardId)).toBeNull();
    });
  });
});
