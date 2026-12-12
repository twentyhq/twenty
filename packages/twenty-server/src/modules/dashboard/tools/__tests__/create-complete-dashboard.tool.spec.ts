import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CreateCompleteDashboardTool } from 'src/modules/dashboard/tools/create-complete-dashboard.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;
const PAGE_LAYOUT_ID = '20202020-cccc-4d02-bf25-6aeccf7ea419';

const buildDeps = ({ insert }: { insert: jest.Mock }) => {
  const destroy = jest.fn().mockResolvedValue(true);

  return {
    destroy,
    deps: {
      pageLayoutService: {
        findByIdOrThrow: jest.fn(),
        create: jest.fn().mockResolvedValue({ id: PAGE_LAYOUT_ID }),
        destroy,
      },
      pageLayoutTabService: {
        findByIdOrThrow: jest.fn(),
        create: jest.fn().mockResolvedValue({ id: 'tab-id' }),
      },
      pageLayoutWidgetService: { create: jest.fn() },
      pageLayoutToolService: {
        computePageLayoutIdentifierMaps: jest.fn(),
        assertWidgetAvailableOnPageLayoutOrThrow: jest.fn(),
      },
      recordPositionService: {
        buildRecordPosition: jest.fn().mockResolvedValue(1),
      },
      workspaceOrmManager: {
        executeInWorkspaceContext: jest
          .fn()
          .mockImplementation(async (fn) => fn()),
        getRepository: jest.fn().mockReturnValue({ insert }),
      },
    },
  };
};

const buildTool = (deps: ReturnType<typeof buildDeps>['deps']) =>
  new CreateCompleteDashboardTool(
    deps.pageLayoutToolService as never,
    deps.pageLayoutService as never,
    deps.pageLayoutTabService as never,
    deps.pageLayoutWidgetService as never,
    deps.workspaceOrmManager as never,
    deps.recordPositionService as never,
  );

describe('CreateCompleteDashboardTool', () => {
  it('destroys the page layout when the permission-checked dashboard insert fails', async () => {
    const insert = jest.fn().mockRejectedValue(new Error('Permission denied'));
    const { deps, destroy } = buildDeps({ insert });

    const tool = buildTool(deps);

    const result = await tool.execute({
      input: { title: 'Revenue', tabs: [{ title: 'Main', widgets: [] }] },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(result.success).toBe(false);
    expect(destroy).toHaveBeenCalledTimes(1);
    expect(destroy).toHaveBeenCalledWith({
      id: PAGE_LAYOUT_ID,
      workspaceId: WORKSPACE_ID,
      isLinkedDashboardAlreadyDestroyed: true,
    });
  });

  it('leaves the page layout in place when the dashboard insert succeeds', async () => {
    const insert = jest.fn().mockResolvedValue(undefined);
    const { deps, destroy } = buildDeps({ insert });

    const tool = buildTool(deps);

    const result = await tool.execute({
      input: { title: 'Revenue', tabs: [{ title: 'Main', widgets: [] }] },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(result.success).toBe(true);
    expect(destroy).not.toHaveBeenCalled();
  });

  it('creates each tab in order with its title and icon', async () => {
    const insert = jest.fn().mockResolvedValue(undefined);
    const { deps } = buildDeps({ insert });

    const tool = buildTool(deps);

    const result = await tool.execute({
      input: {
        title: 'Revenue',
        tabs: [
          { title: 'Overview', icon: 'IconChartBar', widgets: [] },
          { title: 'Details', widgets: [] },
        ],
      },
      context: { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT },
    });

    expect(result.success).toBe(true);
    expect(deps.pageLayoutTabService.create).toHaveBeenNthCalledWith(1, {
      createPageLayoutTabInput: {
        title: 'Overview',
        icon: 'IconChartBar',
        pageLayoutId: PAGE_LAYOUT_ID,
        position: 0,
      },
      workspaceId: WORKSPACE_ID,
    });
    expect(deps.pageLayoutTabService.create).toHaveBeenNthCalledWith(2, {
      createPageLayoutTabInput: {
        title: 'Details',
        icon: undefined,
        pageLayoutId: PAGE_LAYOUT_ID,
        position: 1,
      },
      workspaceId: WORKSPACE_ID,
    });
  });
});
