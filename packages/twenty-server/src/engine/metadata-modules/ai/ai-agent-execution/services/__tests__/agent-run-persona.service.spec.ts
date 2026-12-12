import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { AgentRunPersonaService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-persona.service';
import { type AgentRunInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-inline-config.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { resolveAgentRunPersonaFromInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-persona-from-inline-config.util';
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

const EMPTY_FLAT_ENTITY_MAPS = {
  byUniversalIdentifier: {},
  universalIdentifierById: {},
  universalIdentifiersByApplicationId: {},
};

const buildAgentPersona = (
  application: FlatApplication,
): ResolvedAgentRunPersona => ({
  type: 'agent',
  agentId: 'agent-id',
  application,
  instructions: '',
  modelId: 'model-id',
  modelConfiguration: null,
  responseFormat: null,
  promptCacheKey: 'agent-id',
  permissions: {
    scope: null,
    explicitObjectGrants: { objectPermissions: [] },
  },
});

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
      {
        getOrRecomputeManyOrAllFlatEntityMaps: jest.fn().mockResolvedValue({
          flatObjectMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
          flatFieldMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
          flatSearchFieldMetadataMaps: EMPTY_FLAT_ENTITY_MAPS,
        }),
      } as never,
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

describe('AgentRunPersonaService.resolveRunAuthContext', () => {
  const authContext = {
    type: 'apiKey',
    workspace: { id: WORKSPACE_ID },
    apiKey: { id: 'api-key-id' },
  } as WorkspaceAuthContext;

  it("narrows the caller to the run's agent", async () => {
    const { service, getOrRecompute } = buildService({
      flatApplicationsById: {},
    });

    expect(
      await service.resolveRunAuthContext({
        workspaceId: WORKSPACE_ID,
        persona: buildAgentPersona({ id: 'application-id' } as FlatApplication),
        authContext,
      }),
    ).toMatchObject({
      type: 'apiKey',
      agentId: 'agent-id',
      application: { id: 'application-id' },
    });
    expect(getOrRecompute).not.toHaveBeenCalled();
  });

  it('narrows an inline run to its scope under its application', async () => {
    const { service } = buildService({ flatApplicationsById: {} });

    const runAuthContext = await service.resolveRunAuthContext({
      workspaceId: WORKSPACE_ID,
      persona: resolveAgentRunPersonaFromInlineConfig({
        inlineConfig: INLINE_CONFIG,
        application: { id: 'application-id' } as FlatApplication,
      }),
      authContext,
    });

    expect(runAuthContext).toMatchObject({
      type: 'apiKey',
      application: { id: 'application-id' },
    });
    expect(runAuthContext).toHaveProperty('runtimeLimitingRole');
    expect(runAuthContext).not.toHaveProperty('agentId');
  });

  it('reads nothing for a run handed no data access', async () => {
    const { service } = buildService({ flatApplicationsById: {} });

    expect(
      await service.resolveRunAuthContext({
        workspaceId: WORKSPACE_ID,
        persona: resolveAgentRunPersonaFromInlineConfig({
          inlineConfig: { ...INLINE_CONFIG, scope: null },
          application: { id: 'application-id' } as FlatApplication,
        }),
        authContext,
      }),
    ).toBeUndefined();
  });

  describe("confining an installed application's agent", () => {
    const WORKSPACE_CUSTOM_APPLICATION_ID = 'workspace-custom-application-id';
    const workspace = {
      id: WORKSPACE_ID,
      workspaceCustomApplicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
    };
    const workspaceCustomApplication = {
      id: WORKSPACE_CUSTOM_APPLICATION_ID,
    } as FlatApplication;
    const installedApplication = {
      id: 'installed-application-id',
    } as FlatApplication;

    const resolveFor = ({
      application,
      callerAuthContext,
    }: {
      application: FlatApplication;
      callerAuthContext: WorkspaceAuthContext;
    }) => {
      const { service, getOrRecompute } = buildService({
        flatApplicationsById: {},
      });

      return {
        getOrRecompute,
        runAuthContext: service.resolveRunAuthContext({
          workspaceId: WORKSPACE_ID,
          persona: buildAgentPersona(application),
          authContext: callerAuthContext,
        }),
      };
    };

    it.each([
      [
        'a member',
        {
          type: 'user',
          workspace,
          workspaceMemberId: 'workspace-member-id',
          application: workspaceCustomApplication,
        },
      ],
      [
        'the workspace custom application',
        {
          type: 'application',
          workspace,
          application: workspaceCustomApplication,
        },
      ],
    ])(
      'runs it for %s under its own application',
      async (_, callerAuthContext) => {
        const { runAuthContext, getOrRecompute } = resolveFor({
          application: installedApplication,
          callerAuthContext: callerAuthContext as WorkspaceAuthContext,
        });

        expect(await runAuthContext).toMatchObject({
          type: callerAuthContext.type,
          agentId: 'agent-id',
          application: { id: installedApplication.id },
        });
        expect(getOrRecompute).not.toHaveBeenCalled();
      },
    );

    it("keeps the caller's application for a workspace custom application agent", async () => {
      const { runAuthContext, getOrRecompute } = resolveFor({
        application: workspaceCustomApplication,
        callerAuthContext: {
          type: 'user',
          workspace,
          workspaceMemberId: 'workspace-member-id',
          application: workspaceCustomApplication,
        } as WorkspaceAuthContext,
      });

      expect(await runAuthContext).toMatchObject({
        agentId: 'agent-id',
        application: { id: WORKSPACE_CUSTOM_APPLICATION_ID },
      });
      expect(getOrRecompute).not.toHaveBeenCalled();
    });
  });
});
