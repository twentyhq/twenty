import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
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

const buildFindInstalledFlatApplication = (
  flatApplicationsById: Record<string, object>,
) =>
  jest
    .fn()
    .mockImplementation(
      ({ applicationId }: { applicationId: string }) =>
        flatApplicationsById[applicationId],
    );

const buildService = (
  flatApplicationsById: Record<string, object>,
  findInstalledFlatApplication = buildFindInstalledFlatApplication(
    flatApplicationsById,
  ),
) =>
  new AgentRunPersonaService(
    {} as never,
    {} as never,
    {
      getOrRecompute: jest.fn().mockResolvedValue({
        flatApplicationMaps: { byId: flatApplicationsById },
      }),
    } as never,
    {} as never,
    { findInstalledFlatApplication } as never,
  );

describe('AgentRunPersonaService', () => {
  it('runs a step without an agent under its application', async () => {
    const persona = await buildService({
      'application-id': { id: 'application-id', deletedAt: null },
    }).resolveOrThrow({
      workspaceId: WORKSPACE_ID,
      spec: { agentId: null, inlineConfig: INLINE_CONFIG },
    });

    expect(persona.applicationId).toBe('application-id');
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
      await expect(
        buildService(flatApplicationsById).resolveOrThrow({
          workspaceId: WORKSPACE_ID,
          spec: { agentId: null, inlineConfig: INLINE_CONFIG },
        }),
      ).rejects.toMatchObject({ code: AiExceptionCode.INVALID_AGENT_INPUT });
    },
  );
});

describe('AgentRunPersonaService.resolveRunAuthContext', () => {
  const service = buildService({});
  const authContext = {
    type: 'apiKey',
    workspace: { id: WORKSPACE_ID },
    apiKey: { id: 'api-key-id' },
  } as WorkspaceAuthContext;

  it("narrows the caller to the run's agent", async () => {
    expect(
      await service.resolveRunAuthContext({
        workspaceId: WORKSPACE_ID,
        persona: {
          agentId: 'agent-id',
          applicationId: null,
          permissions: {
            scope: null,
            explicitObjectGrants: { objectPermissions: [] },
          },
        },
        authContext,
      }),
    ).toMatchObject({ type: 'apiKey', agentId: 'agent-id' });
  });

  it('reads nothing for a run handed no data access', async () => {
    expect(
      await service.resolveRunAuthContext({
        workspaceId: WORKSPACE_ID,
        persona: {
          agentId: null,
          applicationId: null,
          permissions: {
            scope: null,
            explicitObjectGrants: null,
          },
        },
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
    const workspaceCustomApplication = { id: WORKSPACE_CUSTOM_APPLICATION_ID };
    const installedApplication = { id: 'installed-application-id' };
    const flatApplicationsById = {
      [WORKSPACE_CUSTOM_APPLICATION_ID]: workspaceCustomApplication,
      [installedApplication.id]: installedApplication,
    };
    const findInstalledFlatApplication =
      buildFindInstalledFlatApplication(flatApplicationsById);
    const serviceWithApplications = buildService(
      flatApplicationsById,
      findInstalledFlatApplication,
    );

    beforeEach(() => {
      findInstalledFlatApplication.mockClear();
    });

    const expectApplicationLookedUpOnce = (applicationId: string) => {
      expect(findInstalledFlatApplication).toHaveBeenCalledTimes(1);
      expect(findInstalledFlatApplication).toHaveBeenCalledWith({
        applicationId,
        workspaceId: WORKSPACE_ID,
      });
    };
    const resolveFor = ({
      applicationId,
      callerAuthContext,
    }: {
      applicationId: string;
      callerAuthContext: WorkspaceAuthContext;
    }) =>
      serviceWithApplications.resolveRunAuthContext({
        workspaceId: WORKSPACE_ID,
        persona: {
          agentId: 'agent-id',
          applicationId,
          permissions: {
            scope: null,
            explicitObjectGrants: { objectPermissions: [] },
          },
        },
        authContext: callerAuthContext,
      });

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
        expect(
          await resolveFor({
            applicationId: installedApplication.id,
            callerAuthContext: callerAuthContext as WorkspaceAuthContext,
          }),
        ).toMatchObject({
          type: callerAuthContext.type,
          agentId: 'agent-id',
          application: { id: installedApplication.id },
        });
        expectApplicationLookedUpOnce(installedApplication.id);
      },
    );

    it("keeps the caller's application for a workspace custom application agent", async () => {
      expect(
        await resolveFor({
          applicationId: WORKSPACE_CUSTOM_APPLICATION_ID,
          callerAuthContext: {
            type: 'user',
            workspace,
            workspaceMemberId: 'workspace-member-id',
            application: workspaceCustomApplication,
          } as WorkspaceAuthContext,
        }),
      ).toMatchObject({
        agentId: 'agent-id',
        application: { id: WORKSPACE_CUSTOM_APPLICATION_ID },
      });
      expectApplicationLookedUpOnce(WORKSPACE_CUSTOM_APPLICATION_ID);
    });

    it('reads nothing for an agent whose application is gone', async () => {
      expect(
        await resolveFor({
          applicationId: 'removed-application-id',
          callerAuthContext: {
            type: 'application',
            workspace,
            application: workspaceCustomApplication,
          } as WorkspaceAuthContext,
        }),
      ).toBeUndefined();
      expectApplicationLookedUpOnce('removed-application-id');
    });
  });
});
