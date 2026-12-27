import { parseCoreAgentTriggers } from '@/object-core/agents/utils/parseCoreAgentTriggers';

const CRON_TRIGGER = {
  id: '5f0d4a4e-6f1c-4a55-9d0e-2f3b7c8d9e10',
  type: 'CRON',
  isActive: true,
  instructions: null,
  settings: { pattern: '0 9 * * 1' },
};

describe('parseCoreAgentTriggers', () => {
  it('keeps the conversation scope of a trigger', () => {
    const trigger = { ...CRON_TRIGGER, conversation: { scope: 'TRIGGER' } };

    expect(parseCoreAgentTriggers([trigger])).toEqual([trigger]);
  });

  it('drops a trigger with an unknown conversation scope', () => {
    expect(
      parseCoreAgentTriggers([
        { ...CRON_TRIGGER, conversation: { scope: 'AGENT' } },
      ]),
    ).toEqual([]);
  });
});
