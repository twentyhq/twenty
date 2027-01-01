import { getAgentTriggerUniversalIdentifier } from '@/application/deterministic-identifier/get-agent-trigger-universal-identifier.util';

const APPLICATION_UNIVERSAL_IDENTIFIER = '11111111-1111-4111-8111-111111111111';
const AGENT_UNIVERSAL_IDENTIFIER = '22222222-2222-4222-8222-222222222222';

describe('getAgentTriggerUniversalIdentifier', () => {
  it('derives a deterministic id from the agent and its trigger id within its application', () => {
    expect(
      getAgentTriggerUniversalIdentifier({
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        agentUniversalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
        agentTriggerId: '33333333-3333-4333-8333-333333333333',
      }),
    ).toBe('3dacca65-eedf-5383-b45c-eb6906e2c910');
  });

  it('gives each trigger of an agent its own identifier', () => {
    expect(
      getAgentTriggerUniversalIdentifier({
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        agentUniversalIdentifier: AGENT_UNIVERSAL_IDENTIFIER,
        agentTriggerId: '44444444-4444-4444-8444-444444444444',
      }),
    ).toBe('575a865b-2e4c-5efd-b375-2528250afb4e');
  });
});
