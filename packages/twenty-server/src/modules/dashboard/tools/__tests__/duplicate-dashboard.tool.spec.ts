import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { DuplicateDashboardTool } from 'src/modules/dashboard/tools/duplicate-dashboard.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const DASHBOARD_ID = '20202020-bbbb-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;

describe('DuplicateDashboardTool', () => {
  it('duplicates the dashboard as the caller', async () => {
    const duplicateDashboard = jest.fn().mockResolvedValue({
      id: '20202020-cccc-4d02-bf25-6aeccf7ea419',
      title: 'Sales (copy)',
    });
    const tool = new DuplicateDashboardTool({ duplicateDashboard } as never);

    const result = await tool.execute({
      input: { id: DASHBOARD_ID },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(result).toMatchObject({
      success: true,
      result: { title: 'Sales (copy)' },
    });
    expect(duplicateDashboard).toHaveBeenCalledWith(DASHBOARD_ID, AUTH_CONTEXT);
  });

  it('reports a failed duplication instead of throwing', async () => {
    const tool = new DuplicateDashboardTool({
      duplicateDashboard: jest
        .fn()
        .mockRejectedValue(new Error('Dashboard not found')),
    } as never);

    const result = await tool.execute({
      input: { id: DASHBOARD_ID },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(result).toMatchObject({
      success: false,
      error: 'Dashboard not found',
    });
  });
});
