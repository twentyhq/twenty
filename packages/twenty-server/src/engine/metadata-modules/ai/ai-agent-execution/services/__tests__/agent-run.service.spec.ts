import { type AgentResponseFormat } from 'twenty-shared/ai';

import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { AgentRunCallerContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-context.service';
import { AgentRunService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION_ID = 'application-id';
const AGENT_ID = 'agent-id';
const AGENT_UNIVERSAL_IDENTIFIER = 'agent-universal-identifier';
const WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER =
  '00000000-0000-4000-8000-000000000002';

const APPLICATION = {
  id: APPLICATION_ID,
  name: 'Research app',
  requestedRoleId: null,
};

const JSON_RESPONSE_FORMAT: AgentResponseFormat = {
  type: 'json',
  schema: {
    type: 'object',
    properties: { summary: { type: 'string' } },
  },
};

const buildService = (overrides: Record<string, unknown>) => {
  const agentRow = {
    id: AGENT_ID,
    universalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
    applicationId: APPLICATION_ID,
    name: 'researcher',
    label: 'Researcher',
    responseFormat: { type: 'text' },
    isActive: true,
    triggers: [],
    overrides: {
      [WORKSPACE_CUSTOM_APPLICATION_UNIVERSAL_IDENTIFIER]: overrides,
    },
  };
  const agentRepository = {
    findOne: jest.fn().mockResolvedValue(agentRow),
  };
  const workspaceCacheService = {
    getOrRecompute: jest.fn().mockResolvedValue({
      flatApplicationMaps: { byId: { [APPLICATION.id]: APPLICATION } },
    }),
  };
  const agentActorContextService = {
    buildApplicationAgentContext: jest.fn().mockResolvedValue({
      application: APPLICATION,
      authContext: {
        type: 'application',
        workspace: { id: WORKSPACE_ID },
        application: APPLICATION,
      },
      agentRoleId: undefined,
    }),
  };
  const agentRunnerService = { start: jest.fn().mockResolvedValue(undefined) };

  const service = new AgentRunService(
    { findPermittedAgentOrThrow: async () => agentRow } as never,
    agentActorContextService as never,
    agentRunnerService as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    new AgentRunCallerContextService(
      new RunIdentityService({} as never, {} as never),
      {} as never,
    ),
    workspaceCacheService as never,
    {
      isReachable: async () => true,
    } as never,
    agentRepository as never,
  );

  return { service, agentRunnerService };
};

const runAgent = (service: AgentRunService) =>
  service.run({
    workspace: { id: WORKSPACE_ID } as never,
    requestUserWorkspaceId: null,
    requestWorkspaceMemberId: null,
    authContext: { type: 'application', application: APPLICATION } as never,
    callerApplication: APPLICATION as never,
    input: {
      agentUniversalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
      prompt: 'Summarize the market',
      waitForCompletion: false,
    },
  });

describe('AgentRunService', () => {
  describe('buildExecutionContext', () => {
    it('reads the thread as the calling application when a run resumes', async () => {
      const { service } = buildService({});

      const executionContext = await service.buildExecutionContext({
        workspaceId: WORKSPACE_ID,
        caller: {
          type: 'AGENT_API_RUN',
          ref: {
            agentId: AGENT_ID,
            identity: { authority: { type: 'application' }, limits: [] },
            requestUserWorkspaceId: null,
            createdBy: {
              source: 'APPLICATION',
              name: APPLICATION.name,
              workspaceMemberId: null,
              context: { applicationId: APPLICATION_ID },
            },
          },
        },
      });

      expect(executionContext.conversationViewer).toEqual({
        workspaceMemberId: undefined,
        applicationId: APPLICATION_ID,
      });
    });
  });

  describe('run', () => {
    it('runs with the overridden label and response format', async () => {
      const { service, agentRunnerService } = buildService({
        label: 'Market researcher',
        responseFormat: JSON_RESPONSE_FORMAT,
      });

      await runAgent(service);

      expect(agentRunnerService.start).toHaveBeenCalledWith(
        expect.objectContaining({
          spec: expect.objectContaining({
            agentId: AGENT_ID,
            title: 'Market researcher',
          }),
        }),
      );
    });

    it('returns the id of the turn the run opens', async () => {
      const { service, agentRunnerService } = buildService({});

      const { runId } = await runAgent(service);

      expect(agentRunnerService.start).toHaveBeenCalledWith(
        expect.objectContaining({
          turnId: runId,
        }),
      );
    });

    it('rejects an overridden response format without output fields', async () => {
      const { service, agentRunnerService } = buildService({
        responseFormat: { type: 'json', schema: { type: 'object' } },
      });

      await expect(runAgent(service)).rejects.toMatchObject(
        new AiException(
          'This agent has no output fields. Add at least one output field to its response format.',
          AiExceptionCode.INVALID_AGENT_INPUT,
        ),
      );
      expect(agentRunnerService.start).not.toHaveBeenCalled();
    });

    it('refuses an agent archived through its overrides', async () => {
      const { service } = buildService({ isActive: false });

      await expect(runAgent(service)).rejects.toMatchObject({
        code: AiExceptionCode.AGENT_IS_INACTIVE,
      });
    });
  });
});
