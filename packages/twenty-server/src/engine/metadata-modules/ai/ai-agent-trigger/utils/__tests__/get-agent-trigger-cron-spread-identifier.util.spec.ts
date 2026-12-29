import { getAgentTriggerCronSpreadIdentifier } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/get-agent-trigger-cron-spread-identifier.util';

describe('getAgentTriggerCronSpreadIdentifier', () => {
  it('should spread ticks on the id the agent gives the trigger, not on the identifier of its row', () => {
    expect(
      getAgentTriggerCronSpreadIdentifier({
        target: {
          type: 'AGENT',
          agentId: 'agent-id',
          agentTriggerId: 'agent-trigger-id',
        },
      }),
    ).toBe('agent-trigger-id');
  });
});
