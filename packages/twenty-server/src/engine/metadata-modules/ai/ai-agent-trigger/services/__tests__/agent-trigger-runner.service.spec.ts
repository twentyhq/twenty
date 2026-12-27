import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';

import { buildAgentRunThreadId } from 'src/engine/metadata-modules/ai/ai-agent-execution/utils/build-agent-run-thread-id.util';
import { AgentTriggerRunnerService } from 'src/engine/metadata-modules/ai/ai-agent-trigger/services/agent-trigger-runner.service';
import { type RunAgentTriggerJobData } from 'src/engine/metadata-modules/ai/ai-agent-trigger/types/run-agent-trigger-job-data.type';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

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

  const buildService = ({
    agent = buildAgent(),
    flatTrigger = buildFlatTrigger(),
  }: {
    agent?: object | null;
    flatTrigger?: FlatTrigger;
  }) =>
    new AgentTriggerRunnerService(
      { start } as never,
      { findConversationWait } as never,
      { register: jest.fn() } as never,
      {} as never,
      {} as never,
      { findOne: jest.fn().mockResolvedValue(agent) } as never,
      {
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
      } as never,
    );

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
    await buildService({}).run(JOB_DATA);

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
    await buildService({
      flatTrigger: buildFlatTrigger({
        targetSettings: {
          instructions: 'Summarize the week',
          conversation: { scope: 'TRIGGER' },
        },
      }),
    }).run(JOB_DATA);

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
    await buildService(state).run(JOB_DATA);

    expect(start).not.toHaveBeenCalled();
  });
});
