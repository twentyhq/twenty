import { executeToolThroughMcp } from 'test/integration/ai/utils/execute-tool-through-mcp.util';
import {
  createTestDashboardWithGraphQL,
  destroyDashboardWithGraphQL,
} from 'test/integration/metadata/suites/dashboard/utils/dashboard-graphql.util';
import { createOnePageLayout } from 'test/integration/metadata/suites/page-layout/utils/create-one-page-layout.util';
import { jestExpectToBeDefined } from 'test/utils/jest-expect-to-be-defined.util.test';
import { PageLayoutType } from 'twenty-shared/types';

type DuplicatedDashboard = {
  id: string;
  title: string | null;
  pageLayoutId: string | null;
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
});
