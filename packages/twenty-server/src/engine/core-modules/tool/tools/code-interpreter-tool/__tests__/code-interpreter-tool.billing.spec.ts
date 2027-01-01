import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { withWorkspaceAuthContext } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type StreamCallbacks } from 'src/engine/core-modules/code-interpreter/drivers/interfaces/code-interpreter-driver.interface';
import { CodeInterpreterTool } from 'src/engine/core-modules/tool/tools/code-interpreter-tool/code-interpreter-tool';
import { UsageOperationType } from 'src/engine/core-modules/usage/enums/usage-operation-type.enum';
import { UsageResourceType } from 'src/engine/core-modules/usage/enums/usage-resource-type.enum';
import { UsageUnit } from 'src/engine/core-modules/usage/enums/usage-unit.enum';

const WORKSPACE_ID = 'workspace-id';
const USER_WORKSPACE_ID = 'user-workspace-id';

const USER_CONTEXT = {
  type: 'user',
  workspace: { id: WORKSPACE_ID },
  user: { id: 'user-id' },
  userWorkspaceId: USER_WORKSPACE_ID,
  application: { id: 'application-id' },
} as WorkspaceAuthContext;

const SUCCESSFUL_RUN = { exitCode: 0, stdout: 'hello', stderr: '', files: [] };

const buildTool = () => {
  const execute = jest.fn(
    async (
      _code: string,
      _files: unknown,
      _context: unknown,
      callbacks: StreamCallbacks,
    ) => {
      callbacks.onRunEnd?.(2_000);

      return SUCCESSFUL_RUN;
    },
  );
  const findUsageRefusal = jest.fn().mockResolvedValue(null);
  const charge = jest.fn().mockResolvedValue({ exhaustedKind: null });

  const tool = new CodeInterpreterTool(
    { execute } as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    { get: () => 'http://localhost:3000' } as never,
    {
      generateApplicationAccessToken: jest
        .fn()
        .mockResolvedValue({ token: 'sandbox-token' }),
    } as never,
    { findUsageRefusal } as never,
    { charge } as never,
  );

  const run = (agentId?: string) =>
    withWorkspaceAuthContext(USER_CONTEXT, () =>
      tool.execute(
        { code: "print('hello')" },
        { workspaceId: WORKSPACE_ID, agentId },
      ),
    );

  return { run, execute, findUsageRefusal, charge };
};

describe('Code interpreter billing', () => {
  it('charges the member for the run and its duration', async () => {
    const { run, charge } = buildTool();

    expect((await run()).success).toBe(true);

    const usage = {
      resourceType: UsageResourceType.AI,
      operationType: UsageOperationType.CODE_EXECUTION,
      resourceId: null,
      spenders: {
        userWorkspaceId: USER_WORKSPACE_ID,
        applicationId: 'application-id',
      },
    };

    expect(charge).toHaveBeenCalledTimes(1);
    expect(charge).toHaveBeenCalledWith({
      workspaceId: WORKSPACE_ID,
      events: [
        {
          ...usage,
          creditsUsedMicro: 100,
          quantity: 1,
          unit: UsageUnit.INVOCATION,
        },
        {
          ...usage,
          creditsUsedMicro: 200,
          quantity: 2_000,
          unit: UsageUnit.MILLISECOND,
        },
      ],
    });
  });

  it('charges an agent run to the agent, not to the person who started it', async () => {
    const { run, charge, findUsageRefusal } = buildTool();

    await run('agent-id');

    const expectedSpenders = {
      userWorkspaceId: undefined,
      applicationId: 'application-id',
      agentId: 'agent-id',
    };

    expect(findUsageRefusal.mock.calls[0][0].spenders).toEqual(
      expectedSpenders,
    );
    expect(charge.mock.calls[0][0].events).toEqual([
      expect.objectContaining({
        unit: UsageUnit.INVOCATION,
        resourceId: 'agent-id',
        spenders: expectedSpenders,
      }),
      expect.objectContaining({
        unit: UsageUnit.MILLISECOND,
        resourceId: 'agent-id',
        spenders: expectedSpenders,
      }),
    ]);
  });

  it('charges a run that times out', async () => {
    const { run, execute, charge } = buildTool();

    execute.mockImplementationOnce(
      async (_code, _files, _context, callbacks) => {
        callbacks.onRunEnd?.(60_000);
        throw new Error('Execution timed out');
      },
    );

    expect((await run()).success).toBe(false);
    expect(charge).toHaveBeenCalledTimes(1);
    expect(charge.mock.calls[0][0].events).toContainEqual(
      expect.objectContaining({
        creditsUsedMicro: 6_000,
        quantity: 60_000,
        unit: UsageUnit.MILLISECOND,
      }),
    );
  });

  it('does not charge when the sandbox never ran the code', async () => {
    const { run, execute, charge } = buildTool();

    execute.mockRejectedValueOnce(new Error('Sandbox creation failed'));

    expect((await run()).success).toBe(false);
    expect(charge).not.toHaveBeenCalled();
  });

  it('refuses to run without credits', async () => {
    const { run, execute, findUsageRefusal, charge } = buildTool();

    findUsageRefusal.mockResolvedValueOnce({
      kind: 'quotaExhausted',
      exhaustedScope: { exhaustedKind: 'workspaceAllowance' },
    });

    expect(await run()).toEqual({
      success: false,
      message: 'Code interpreter is unavailable',
      error: 'Credit allowance exhausted for this billing period',
    });
    expect(execute).not.toHaveBeenCalled();
    expect(charge).not.toHaveBeenCalled();
  });

  it('keeps the result when charging fails', async () => {
    const { run, charge } = buildTool();

    charge.mockRejectedValueOnce(new Error('Redis is down'));

    expect((await run()).success).toBe(true);
  });
});
