import { getAgentTriggerUniversalIdentifier } from 'twenty-shared/application';

import { findRunnableAgentTrigger } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/find-runnable-agent-trigger.util';

type FindRunnableAgentTriggerArgs = Parameters<
  typeof findRunnableAgentTrigger
>[0];

type FlatTriggerToRun = NonNullable<
  FindRunnableAgentTriggerArgs['flatTriggerMaps']['byUniversalIdentifier'][string]
>;

const APPLICATION_UNIVERSAL_IDENTIFIER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const AGENT_UNIVERSAL_IDENTIFIER = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const AGENT_TRIGGER_ID = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const TRIGGER_UNIVERSAL_IDENTIFIER = getAgentTriggerUniversalIdentifier({
  applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
  agentUniversalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
  agentTriggerId: AGENT_TRIGGER_ID,
});

const AGENT: FindRunnableAgentTriggerArgs['agent'] = {
  id: 'agent-id',
  universalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
  isActive: true,
};

const FLAT_TRIGGER: FlatTriggerToRun = {
  universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
  isActive: true,
  agentId: 'agent-id',
  targetSettings: {
    instructions: 'Summarize the week',
    conversation: { scope: 'TRIGGER' },
  },
};

const findTrigger = ({
  triggerId = TRIGGER_UNIVERSAL_IDENTIFIER,
  agent = AGENT,
  applicationUniversalIdentifier = APPLICATION_UNIVERSAL_IDENTIFIER,
  flatTriggerUniversalIdentifier = TRIGGER_UNIVERSAL_IDENTIFIER,
  flatTrigger = FLAT_TRIGGER,
}: {
  triggerId?: string;
  agent?: FindRunnableAgentTriggerArgs['agent'];
  applicationUniversalIdentifier?: string | null;
  flatTriggerUniversalIdentifier?: string;
  flatTrigger?: FlatTriggerToRun;
}) =>
  findRunnableAgentTrigger({
    agent,
    triggerId,
    applicationUniversalIdentifier: applicationUniversalIdentifier ?? undefined,
    flatTriggerMaps: {
      byUniversalIdentifier: { [flatTriggerUniversalIdentifier]: flatTrigger },
    },
  });

describe('findRunnableAgentTrigger', () => {
  it('should read what a run needs from the row', () => {
    expect(findTrigger({})).toEqual({
      universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
      instructions: 'Summarize the week',
      conversation: { scope: 'TRIGGER' },
    });
  });

  it('should find the row of a run queued or suspended under the id the agent gives the trigger', () => {
    expect(findTrigger({ triggerId: AGENT_TRIGGER_ID })).toEqual({
      universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
      instructions: 'Summarize the week',
      conversation: { scope: 'TRIGGER' },
    });
  });

  it.each([
    [
      'its row is paused',
      { flatTrigger: { ...FLAT_TRIGGER, isActive: false } },
    ],
    [
      'it has no row',
      { flatTriggerUniversalIdentifier: 'another-universal-identifier' },
    ],
    [
      'its row belongs to another agent',
      { flatTrigger: { ...FLAT_TRIGGER, agentId: 'other-agent-id' } },
    ],
    [
      'its row has no instructions',
      { flatTrigger: { ...FLAT_TRIGGER, targetSettings: null } },
    ],
    ['its agent is inactive', { agent: { ...AGENT, isActive: false } }],
    ['its application is gone', { applicationUniversalIdentifier: null }],
  ])('should find no trigger to run when %s', (_, state) => {
    expect(findTrigger(state)).toBeUndefined();
  });
});
