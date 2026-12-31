import { type AgentRunCaller } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-caller.type';
import { AgentRunDelegationService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-delegation.service';

const PARENT_CALLER: AgentRunCaller = {
  type: 'AGENT_API_RUN',
  ref: { agentId: 'parent-agent' },
};

const DELEGATED_CALLER: AgentRunCaller = {
  type: 'AGENT_DELEGATION',
  ref: {
    runId: 'run-id',
    parent: { threadId: 'parent-thread', caller: PARENT_CALLER },
    limits: [{ type: 'agent', agentId: 'parent-agent' }],
  },
};

const PARENT_EXECUTION_CONTEXT = {
  authContext: {
    type: 'apiKey',
    workspace: { id: 'workspace-id' },
    apiKey: { id: 'api-key-id' },
    agentId: 'parent-agent',
  },
  turnCreatedBy: { source: 'API', name: 'Key' },
  userWorkspaceId: 'billed-user-workspace',
};

const buildAgent = (overrides: Record<string, unknown>) => ({
  id: 'agent-id',
  label: 'Agent',
  description: null,
  isActive: true,
  isSystem: false,
  isPrivate: false,
  applicationId: 'application-id',
  ...overrides,
});

const buildService = ({
  parentCallerWaitingState = 'WAITING',
  parentWakeUp = null,
  isParentAtWork = false,
  agents = [],
  reachableApplicationIds = ['application-id'],
  runnableAgentIds = [],
}: {
  parentCallerWaitingState?: 'WAITING' | 'NOT_READY' | 'GONE';
  parentWakeUp?: { id: string } | null;
  isParentAtWork?: boolean;
  agents?: ReturnType<typeof buildAgent>[];
  reachableApplicationIds?: string[];
  runnableAgentIds?: string[];
} = {}) => {
  const parentHandler = {
    getWaitingState: jest.fn().mockResolvedValue(parentCallerWaitingState),
    buildExecutionContext: jest
      .fn()
      .mockResolvedValue(PARENT_EXECUTION_CONTEXT),
  };
  const agentRunSuspensionService = {
    findRunWaitingOnRun: jest.fn().mockResolvedValue(parentWakeUp),
    scheduleContinuation: jest.fn().mockResolvedValue(undefined),
  };
  const service = new AgentRunDelegationService(
    { getHandlerOrThrow: () => parentHandler } as never,
    agentRunSuspensionService as never,
    {
      buildIsPermittedToCaller:
        async () =>
        ({ id }: { id: string }) =>
          runnableAgentIds.includes(id),
    } as never,
    {
      resolveReachableApplications: jest.fn().mockResolvedValue({
        type: 'some',
        applicationIds: new Set(reachableApplicationIds),
      }),
    } as never,
    {
      getOrRecompute: jest.fn().mockResolvedValue({
        flatAgentMaps: {
          byUniversalIdentifier: Object.fromEntries(
            agents.map((agent) => [agent.id, agent]),
          ),
        },
      }),
    } as never,
    { existsBy: jest.fn().mockResolvedValue(isParentAtWork) } as never,
  );

  return { service, parentHandler, agentRunSuspensionService };
};

const callerInput = { workspaceId: 'workspace-id', caller: DELEGATED_CALLER };

const findDelegation = ({
  service,
  startRun = jest.fn().mockResolvedValue(undefined),
  isReviewed = false,
}: {
  service: AgentRunDelegationService;
  startRun?: jest.Mock;
  isReviewed?: boolean;
}) =>
  service.findDelegation({
    workspaceId: 'workspace-id',
    parent: {
      threadId: 'parent-thread',
      caller: PARENT_CALLER,
      persona: {
        agentId: 'parent-agent',
        application: { id: 'application-id' },
        permissions: { scope: null, explicitObjectGrants: {} },
      } as never,
      executionContext: PARENT_EXECUTION_CONTEXT as never,
      isReviewed,
    },
    startRun,
  });

describe('AgentRunDelegationService', () => {
  describe('findDelegation', () => {
    it('offers the active agents of applications the run can reach, system agents aside', async () => {
      const { service } = buildService({
        agents: [
          buildAgent({ id: 'reachable', label: 'Reachable' }),
          buildAgent({ id: 'archived', isActive: false }),
          buildAgent({ id: 'system', isSystem: true }),
          buildAgent({ id: 'foreign', applicationId: 'other-application' }),
        ],
      });

      await expect(findDelegation({ service })).resolves.toMatchObject({
        agents: [{ id: 'reachable', label: 'Reachable', description: null }],
      });
    });

    it('offers a private agent only to a run that may run it', async () => {
      const { service } = buildService({
        agents: [
          buildAgent({ id: 'private', isPrivate: true }),
          buildAgent({ id: 'shared-with-run', isPrivate: true }),
        ],
        runnableAgentIds: ['shared-with-run'],
      });

      await expect(findDelegation({ service })).resolves.toMatchObject({
        agents: [{ id: 'shared-with-run' }],
      });
    });

    it('offers nothing to a run without an agent it may run', async () => {
      const { service } = buildService({
        agents: [buildAgent({ applicationId: 'other-application' })],
      });

      await expect(findDelegation({ service })).resolves.toBeUndefined();
    });

    it('starts a run that has the delegating run as its caller, cannot delegate, and keeps its limits', async () => {
      const startRun = jest.fn().mockResolvedValue(undefined);
      const { service } = buildService({ agents: [buildAgent({})] });
      const delegation = await findDelegation({ service, startRun });

      const { runId, threadId } = await delegation!.startRun({
        agentId: 'agent-id',
        input: 'Research the account',
      });

      expect(startRun).toHaveBeenCalledWith(
        expect.objectContaining({
          conversation: { threadId, isCreated: true },
          turnId: runId,
          caller: {
            type: 'AGENT_DELEGATION',
            ref: {
              runId,
              parent: { threadId: 'parent-thread', caller: PARENT_CALLER },
              limits: [{ type: 'agent', agentId: 'parent-agent' }],
            },
          },
          spec: expect.objectContaining({
            agentId: 'agent-id',
            capabilities: { canAskHumans: false, isDelegatorReviewed: false },
          }),
          prompt: expect.objectContaining({
            messages: [{ role: 'user', content: 'Research the account' }],
          }),
        }),
      );
    });

    it('tells the run it starts that the delegating run is reviewed', async () => {
      const startRun = jest.fn().mockResolvedValue(undefined);
      const { service } = buildService({ agents: [buildAgent({})] });
      const delegation = await findDelegation({
        service,
        startRun,
        isReviewed: true,
      });

      await delegation!.startRun({
        agentId: 'agent-id',
        input: 'Research the account',
      });

      expect(startRun).toHaveBeenCalledTimes(1);
      expect(startRun).toHaveBeenCalledWith(
        expect.objectContaining({
          spec: expect.objectContaining({
            capabilities: { canAskHumans: false, isDelegatorReviewed: true },
          }),
        }),
      );
    });
  });

  describe('buildExecutionContext', () => {
    it("acts and is billed as the parent's caller, within the limits the parent handed over", async () => {
      const { service } = buildService();

      await expect(service.buildExecutionContext(callerInput)).resolves.toEqual(
        {
          ...PARENT_EXECUTION_CONTEXT,
          authContext: {
            ...PARENT_EXECUTION_CONTEXT.authContext,
            limits: [{ type: 'agent', agentId: 'parent-agent' }],
          },
        },
      );
    });
  });

  describe('getWaitingState', () => {
    it.each([
      [
        'is gone once the caller of its parent is',
        {
          parentCallerWaitingState: 'GONE' as const,
          parentWakeUp: { id: 'wake-up' },
        },
        'GONE',
      ],
      [
        'is waited on by a parent suspended on it',
        { parentWakeUp: { id: 'wake-up' } },
        'WAITING',
      ],
      [
        'is not waited on yet by a parent still at work',
        { isParentAtWork: true },
        'NOT_READY',
      ],
      ['is gone once its parent stopped waiting on it', {}, 'GONE'],
    ])('%s', async (_name, state, expected) => {
      const { service } = buildService(state);

      await expect(service.getWaitingState(callerInput)).resolves.toBe(
        expected,
      );
    });
  });

  describe('onOutcome', () => {
    const outcome = {
      status: 'COMPLETED' as const,
      result: { response: 'Done' },
    };

    it('continues the parent with how the run ended', async () => {
      const { service, agentRunSuspensionService } = buildService({
        parentWakeUp: { id: 'wake-up' },
      });

      await service.onOutcome({ ...callerInput, outcome });

      expect(
        agentRunSuspensionService.scheduleContinuation,
      ).toHaveBeenCalledWith({
        workspaceId: 'workspace-id',
        threadId: 'parent-thread',
        wakeUpId: 'wake-up',
        outcome: { type: 'RUN_SETTLED', run: outcome },
      });
    });

    it('drops the outcome of a run its parent no longer waits on', async () => {
      const { service, agentRunSuspensionService } = buildService();

      await service.onOutcome({ ...callerInput, outcome });

      expect(
        agentRunSuspensionService.scheduleContinuation,
      ).not.toHaveBeenCalled();
    });
  });
});
