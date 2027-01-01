import { AgentRunPersonaService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-persona.service';
import { type AgentRunInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-inline-config.type';
import { AiExceptionCode } from 'src/engine/metadata-modules/ai/ai.exception';

const WORKSPACE_ID = 'workspace-id';

const INLINE_CONFIG: AgentRunInlineConfig = {
  instructions: 'Summarize the record.',
  modelId: 'model-id',
  modelConfiguration: null,
  scope: {},
  promptCacheKey: 'workflow-step:step-id',
  applicationId: 'application-id',
};

const buildService = ({
  flatApplicationsById,
  agent = null,
}: {
  flatApplicationsById: Record<string, object>;
  agent?: object | null;
}) => {
  const getOrRecompute = jest.fn().mockResolvedValue({
    flatApplicationMaps: { byId: flatApplicationsById },
  });

  return {
    getOrRecompute,
    service: new AgentRunPersonaService(
      { findOne: jest.fn().mockResolvedValue(agent) } as never,
      { findAgentRoleId: jest.fn().mockResolvedValue(undefined) } as never,
      { getOrRecompute } as never,
    ),
  };
};

const expectApplicationsReadOnce = (
  getOrRecompute: ReturnType<typeof buildService>['getOrRecompute'],
) => {
  expect(getOrRecompute).toHaveBeenCalledTimes(1);
  expect(getOrRecompute).toHaveBeenCalledWith(WORKSPACE_ID, [
    'flatApplicationMaps',
  ]);
};

describe('AgentRunPersonaService', () => {
  it('resolves the assistant without an application nor grants of its own', async () => {
    const { service, getOrRecompute } = buildService({
      flatApplicationsById: {},
    });

    await expect(
      service.resolveOrThrow({
        workspaceId: WORKSPACE_ID,
        spec: { agentId: null, assistant: { modelId: 'model-id' } },
      }),
    ).resolves.toEqual({
      type: 'assistant',
      agentId: null,
      modelId: 'model-id',
      responseFormat: null,
    });
    expect(getOrRecompute).not.toHaveBeenCalled();
  });

  it('runs a step without an agent under its application', async () => {
    const { service } = buildService({
      flatApplicationsById: {
        'application-id': { id: 'application-id', deletedAt: null },
      },
    });

    const persona = await service.resolveOrThrow({
      workspaceId: WORKSPACE_ID,
      spec: { agentId: null, inlineConfig: INLINE_CONFIG },
    });

    expect(persona.application.id).toBe('application-id');
    expect(persona.permissions.scope).toEqual({});
  });

  it.each([
    ['no longer exists', {}],
    [
      'was deleted',
      { 'application-id': { id: 'application-id', deletedAt: new Date() } },
    ],
  ])(
    'fails a step without an agent whose application %s',
    async (_, flatApplicationsById) => {
      const { service } = buildService({ flatApplicationsById });

      await expect(
        service.resolveOrThrow({
          workspaceId: WORKSPACE_ID,
          spec: { agentId: null, inlineConfig: INLINE_CONFIG },
        }),
      ).rejects.toMatchObject({ code: AiExceptionCode.INVALID_AGENT_INPUT });
    },
  );

  it('runs an agent under its application', async () => {
    const { service, getOrRecompute } = buildService({
      flatApplicationsById: {
        'application-id': { id: 'application-id', deletedAt: null },
      },
      agent: {
        id: 'agent-id',
        applicationId: 'application-id',
        isActive: true,
      },
    });

    const persona = await service.resolveOrThrow({
      workspaceId: WORKSPACE_ID,
      spec: { agentId: 'agent-id' },
    });

    expect(persona.application.id).toBe('application-id');
    expectApplicationsReadOnce(getOrRecompute);
  });

  it.each([
    ['no longer exists', {}],
    [
      'was deleted',
      { 'application-id': { id: 'application-id', deletedAt: new Date() } },
    ],
  ])(
    'fails a run of an agent whose application %s',
    async (_, flatApplicationsById) => {
      const { service, getOrRecompute } = buildService({
        flatApplicationsById,
        agent: {
          id: 'agent-id',
          applicationId: 'application-id',
          isActive: true,
        },
      });

      await expect(
        service.resolveOrThrow({
          workspaceId: WORKSPACE_ID,
          spec: { agentId: 'agent-id' },
        }),
      ).rejects.toMatchObject({ code: AiExceptionCode.INVALID_AGENT_INPUT });
      expectApplicationsReadOnce(getOrRecompute);
    },
  );
});
