import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { type AgentRunInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/agent-run-inline-config.type';
import { type ResolvedAgentRunPersona } from 'src/engine/metadata-modules/ai/ai-agent-execution/types/resolved-agent-run-persona.type';
import { resolveAgentRunAuthContext } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-auth-context.util';
import { resolveAgentRunPersonaFromInlineConfig } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/resolve-agent-run-persona-from-inline-config.util';

const WORKSPACE_ID = 'workspace-id';

const INLINE_CONFIG: AgentRunInlineConfig = {
  instructions: 'Summarize the record.',
  modelId: 'model-id',
  modelConfiguration: null,
  scope: {},
  promptCacheKey: 'workflow-step:step-id',
  applicationId: 'application-id',
};

const buildAgentPersona = (
  application: FlatApplication,
): ResolvedAgentRunPersona => ({
  type: 'agent',
  agentId: 'agent-id',
  hasReviewer: false,
  application,
  instructions: '',
  modelId: 'model-id',
  modelConfiguration: null,
  responseFormat: null,
  promptCacheKey: 'agent-id',
  permissions: {
    scope: null,
    explicitObjectGrants: {},
  },
});

describe('resolveAgentRunAuthContext', () => {
  const authContext = {
    type: 'apiKey',
    workspace: { id: WORKSPACE_ID },
    apiKey: { id: 'api-key-id' },
  } as WorkspaceAuthContext;

  it("narrows the caller to the run's agent", () => {
    expect(
      resolveAgentRunAuthContext({
        persona: buildAgentPersona({ id: 'application-id' } as FlatApplication),
        authContext,
      }),
    ).toMatchObject({
      type: 'apiKey',
      agentId: 'agent-id',
      application: { id: 'application-id' },
    });
  });

  it('leaves the assistant the authority of the member it answers', () => {
    expect(
      resolveAgentRunAuthContext({
        persona: {
          type: 'assistant',
          agentId: null,
          modelId: null,
          responseFormat: null,
        },
        authContext,
      }),
    ).toBe(authContext);
  });

  it('narrows an inline run to its scope under its application', () => {
    const runAuthContext = resolveAgentRunAuthContext({
      persona: resolveAgentRunPersonaFromInlineConfig({
        inlineConfig: INLINE_CONFIG,
        application: { id: 'application-id' } as FlatApplication,
      }),
      authContext: {
        ...authContext,
        limits: [{ type: 'agent', agentId: 'outer-agent-id' }],
      } as WorkspaceAuthContext,
    });

    expect(runAuthContext).toMatchObject({
      type: 'apiKey',
      application: { id: 'application-id' },
    });
    expect(runAuthContext).toHaveProperty('limits', [
      { type: 'agent', agentId: 'outer-agent-id' },
      { type: 'scope', scope: {} },
    ]);
    expect(runAuthContext).not.toHaveProperty('agentId');
  });

  it('reads nothing for a run handed no data access', () => {
    expect(
      resolveAgentRunAuthContext({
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
      return {
        runAuthContext: resolveAgentRunAuthContext({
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
    ])('runs it for %s under its own application', (_, callerAuthContext) => {
      const { runAuthContext } = resolveFor({
        application: installedApplication,
        callerAuthContext: callerAuthContext as WorkspaceAuthContext,
      });

      expect(runAuthContext).toMatchObject({
        type: callerAuthContext.type,
        agentId: 'agent-id',
        application: { id: installedApplication.id },
      });
    });

    it("keeps the caller's application for a workspace custom application agent", () => {
      const { runAuthContext } = resolveFor({
        application: workspaceCustomApplication,
        callerAuthContext: {
          type: 'user',
          workspace,
          workspaceMemberId: 'workspace-member-id',
          application: workspaceCustomApplication,
        } as WorkspaceAuthContext,
      });

      expect(runAuthContext).toMatchObject({
        agentId: 'agent-id',
        application: { id: WORKSPACE_CUSTOM_APPLICATION_ID },
      });
    });
  });
});
