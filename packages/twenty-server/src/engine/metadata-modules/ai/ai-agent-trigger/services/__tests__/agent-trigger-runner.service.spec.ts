import { Test } from '@nestjs/testing';

import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';

import { RunIdentityService } from 'src/engine/core-modules/run-identity/services/run-identity.service';
import { TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { AgentActorContextService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-actor-context.service';
import { AgentRunCallerHandlerRegistryService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-caller-handler-registry.service';
import { AgentRunSuspensionService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-run-suspension.service';
import { AgentRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-execution/services/agent-runner.service';
import { buildAgentRunThreadId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-thread-id.util';
import { AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { type RunAgentTriggerJobData } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/run-agent-trigger-job-data.type';
import { AgentEntity } from 'src/engine/metadata-modules/ai/ai-agent/entities/agent.entity';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

import { getWorkspaceScopedRepositoryToken } from 'src/engine/twenty-orm/workspace-scoped-repository/get-workspace-scoped-repository-token.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const WORKSPACE_ID = 'workspace-id';
const APPLICATION_ID = 'application-id';
const APPLICATION_UNIVERSAL_IDENTIFIER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const AGENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const AGENT_TRIGGER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const TRIGGER_UNIVERSAL_IDENTIFIER = getAgentTriggerUniversalIdentifier({
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  agentUniversalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
  agentTriggerId: AGENT_TRIGGER_ID,
});

// The shape a job queued by the previous release has
const JOB_DATA: RunAgentTriggerJobData = {
  workspaceId: WORKSPACE_ID,
  agentId: 'agent-id',
  triggerId: AGENT_TRIGGER_ID,
  payload: { type: 'CRON', firedAt: '2026-04-02T15:00:00.000Z' },
};

const buildAgent = (overrides: object = {}) => ({
  id: 'agent-id',
  universalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
  applicationId: APPLICATION_ID,
  label: 'Weekly digest',
  isActive: true,
  // Stale on purpose: the row is what a run reads
  triggers: [
    {
      id: AGENT_TRIGGER_ID,
      type: 'CRON',
      settings: { pattern: '0 9 * * 1' },
      isActive: false,
      instructions: 'Stale instructions',
    },
  ],
  ...overrides,
});

const buildFlatTrigger = (overrides: Partial<FlatTrigger> = {}) =>
  ({
    universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
    isActive: true,
    agentId: 'agent-id',
    targetSettings: { instructions: 'Summarize the week' },
    ...overrides,
  }) as FlatTrigger;

describe('AgentTriggerRunnerService', () => {
  let start: jest.Mock;
  let findConversationWait: jest.Mock;

  const buildService = async ({
    agent = buildAgent(),
    flatTrigger = buildFlatTrigger(),
    areTriggerRowsReady = true,
  }: {
    agent?: object | null;
    flatTrigger?: FlatTrigger;
    areTriggerRowsReady?: boolean;
  }) => {
    const module = await Test.createTestingModule({
      providers: [
        AgentTriggerRunnerService,
        { provide: AgentRunnerService, useValue: { start } },
        {
          provide: AgentRunSuspensionService,
          useValue: { findConversationWait },
        },
        {
          provide: AgentRunCallerHandlerRegistryService,
          useValue: { register: jest.fn() },
        },
        { provide: AgentActorContextService, useValue: {} },
        { provide: RunIdentityService, useValue: {} },
        {
          provide: getWorkspaceScopedRepositoryToken(AgentEntity),
          useValue: { findOne: jest.fn().mockResolvedValue(agent) },
        },
        {
          provide: WorkspaceCacheService,
          useValue: {
            getOrRecompute: jest.fn().mockResolvedValue({
              flatTriggerMaps: {
                byUniversalIdentifier: {
                  [flatTrigger.universalIdentifier]: flatTrigger,
                },
              },
              flatApplicationMaps: {
                byId: {
                  [APPLICATION_ID]: {
                    universalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
                  },
                },
              },
              flatObjectMetadataMaps: { byUniversalIdentifier: {} },
              flatFieldMetadataMaps: { byUniversalIdentifier: {} },
            }),
          },
        },
        {
          provide: TriggerRowsReadinessService,
          useValue: {
            areTriggerRowsReady: jest
              .fn()
              .mockResolvedValue(areTriggerRowsReady),
          },
        },
      ],
    }).compile();

    return module.get(AgentTriggerRunnerService);
  };

  const buildThreadId = (threadKey: string) =>
    buildAgentRunThreadId({
      applicationId: APPLICATION_ID,
      agentId: 'agent-id',
      threadKey,
    });

  beforeEach(() => {
    start = jest.fn().mockResolvedValue(undefined);
    findConversationWait = jest.fn().mockResolvedValue({ isWaiting: false });
  });

  it('should run a job naming the trigger by the id its agent gives it, with the instructions of its row', async () => {
    await (await buildService({})).run(JOB_DATA);

    expect(start).toHaveBeenCalledTimes(1);

    const [{ caller, prompt, conversation }] = start.mock.calls[0];

    expect(caller).toMatchObject({
      type: 'AGENT_TRIGGER',
      ref: { agentId: 'agent-id', triggerId: AGENT_TRIGGER_ID },
    });
    expect(JSON.stringify(prompt.messages)).toContain('Summarize the week');
    expect(JSON.stringify(prompt.messages)).not.toContain('Stale instructions');
    expect(conversation.isCreated).toBe(true);
    expect(conversation.threadId).not.toBe(
      buildThreadId(`trigger:${AGENT_TRIGGER_ID}`),
    );
  });

  it('should keep the conversation of a trigger, keyed on the id its agent gives it', async () => {
    const service = await buildService({
      flatTrigger: buildFlatTrigger({
        targetSettings: {
          instructions: 'Summarize the week',
          conversation: { scope: 'TRIGGER' },
        },
      }),
    });

    await service.run(JOB_DATA);

    expect(start.mock.calls[0][0].conversation).toEqual({
      threadId: buildThreadId(`trigger:${AGENT_TRIGGER_ID}`),
      isCreated: false,
    });
  });

  it.each([
    [
      'its row is paused',
      { flatTrigger: buildFlatTrigger({ isActive: false }) },
    ],
    [
      'it has no row',
      {
        flatTrigger: buildFlatTrigger({
          universalIdentifier: 'another-universal-identifier',
        }),
      },
    ],
    [
      'its row belongs to another agent',
      { flatTrigger: buildFlatTrigger({ agentId: 'other-agent-id' }) },
    ],
    [
      'its row has no instructions',
      { flatTrigger: buildFlatTrigger({ targetSettings: null }) },
    ],
    ['its agent is inactive', { agent: buildAgent({ isActive: false }) }],
    ['its agent is gone', { agent: null }],
  ])('should not run a trigger when %s', async (_, state) => {
    await (await buildService(state)).run(JOB_DATA);

    expect(start).not.toHaveBeenCalled();
  });

  describe('until the trigger rows are ready', () => {
    const ACTIVE_AGENT_TRIGGER = {
      id: AGENT_TRIGGER_ID,
      type: 'CRON',
      settings: { pattern: '0 9 * * 1' },
      isActive: true,
      instructions: 'Instructions stored on the agent',
    };

    it('should run a trigger from the list its agent stores, whatever its row says', async () => {
      const service = await buildService({
        agent: buildAgent({ triggers: [ACTIVE_AGENT_TRIGGER] }),
        flatTrigger: buildFlatTrigger({ isActive: false }),
        areTriggerRowsReady: false,
      });

      await service.run(JOB_DATA);

      expect(start).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(start.mock.calls[0][0].prompt.messages)).toContain(
        'Instructions stored on the agent',
      );
    });

    it.each([
      [
        'its agent stores it as paused',
        buildAgent({
          triggers: [{ ...ACTIVE_AGENT_TRIGGER, isActive: false }],
        }),
      ],
      ['its agent no longer stores it', buildAgent({ triggers: [] })],
      [
        'its agent is inactive',
        buildAgent({ triggers: [ACTIVE_AGENT_TRIGGER], isActive: false }),
      ],
    ])('should not run a trigger when %s', async (_, agent) => {
      const service = await buildService({ agent, areTriggerRowsReady: false });

      await service.run(JOB_DATA);

      expect(start).not.toHaveBeenCalled();
    });
  });
});
