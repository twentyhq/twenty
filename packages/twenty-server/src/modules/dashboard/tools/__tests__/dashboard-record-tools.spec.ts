import { Test } from '@nestjs/testing';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { DeleteDashboardTool } from 'src/modules/dashboard/tools/delete-dashboard.tool';
import { UpdateDashboardTool } from 'src/modules/dashboard/tools/update-dashboard.tool';

const WORKSPACE_ID = '20202020-aaaa-4d02-bf25-6aeccf7ea419';
const DASHBOARD_ID = '20202020-ffff-4d02-bf25-6aeccf7ea419';
const AUTH_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
} as WorkspaceAuthContext;

const buildRepository = (existingDashboard: { title: string } | null) => ({
  update: jest
    .fn()
    .mockResolvedValue({ affected: existingDashboard === null ? 0 : 1 }),
  findOne: jest.fn().mockResolvedValue(existingDashboard),
  softDelete: jest.fn().mockResolvedValue({ affected: 1 }),
});

const createTools = async (repository: ReturnType<typeof buildRepository>) => {
  const module = await Test.createTestingModule({
    providers: [
      UpdateDashboardTool,
      DeleteDashboardTool,
      {
        provide: WorkspaceOrmManager,
        useValue: {
          executeInWorkspaceContext: (callback: () => Promise<unknown>) =>
            callback(),
          getRepository: () => repository,
        },
      },
    ],
  }).compile();

  return {
    updateTool: module.get(UpdateDashboardTool),
    deleteTool: module.get(DeleteDashboardTool),
  };
};

const context = { workspaceId: WORKSPACE_ID, authContext: AUTH_CONTEXT };

describe('dashboard record tools', () => {
  it('renames a dashboard and soft-deletes it', async () => {
    const repository = buildRepository({ title: 'Pipeline' });
    const { updateTool, deleteTool } = await createTools(repository);

    expect(
      await updateTool.execute({
        context,
        input: updateTool.inputSchema.parse({
          id: DASHBOARD_ID,
          title: ' Pipeline review ',
        }),
      }),
    ).toMatchObject({
      success: true,
      result: { id: DASHBOARD_ID, title: 'Pipeline review' },
    });
    expect(repository.update).toHaveBeenCalledWith(
      { id: DASHBOARD_ID },
      { title: 'Pipeline review' },
    );

    expect(
      await deleteTool.execute({
        context,
        input: deleteTool.inputSchema.parse({ id: DASHBOARD_ID }),
      }),
    ).toMatchObject({
      success: true,
      result: { id: DASHBOARD_ID, title: 'Pipeline' },
    });
    expect(repository.softDelete).toHaveBeenCalledWith({ id: DASHBOARD_ID });
  });

  it('reports a dashboard that does not exist without deleting anything', async () => {
    const repository = buildRepository(null);
    const { updateTool, deleteTool } = await createTools(repository);

    expect(
      await updateTool.execute({
        context,
        input: updateTool.inputSchema.parse({ id: DASHBOARD_ID, title: 'X' }),
      }),
    ).toMatchObject({ success: false, error: 'DASHBOARD_NOT_FOUND' });
    expect(
      await deleteTool.execute({
        context,
        input: deleteTool.inputSchema.parse({ id: DASHBOARD_ID }),
      }),
    ).toMatchObject({ success: false, error: 'DASHBOARD_NOT_FOUND' });
    expect(repository.softDelete).not.toHaveBeenCalled();
  });
});
