import { buildAgentTriggerThreadKey } from 'src/engine/metadata-modules/ai/ai-agent-trigger/utils/build-agent-trigger-thread-key.util';

describe('buildAgentTriggerThreadKey', () => {
  it('gives each firing its own conversation by default', () => {
    const trigger = { universalIdentifier: 'trigger-id' };

    expect(buildAgentTriggerThreadKey(trigger)).not.toBe(
      buildAgentTriggerThreadKey(trigger),
    );
  });

  it('gives each firing its own conversation in the RUN scope', () => {
    const trigger = {
      universalIdentifier: 'trigger-id',
      conversation: { scope: 'RUN' },
    } as const;

    expect(buildAgentTriggerThreadKey(trigger)).not.toBe(
      buildAgentTriggerThreadKey(trigger),
    );
  });

  it('gives every firing the same conversation in the TRIGGER scope', () => {
    const trigger = {
      universalIdentifier: 'trigger-id',
      conversation: { scope: 'TRIGGER' },
    } as const;

    expect(buildAgentTriggerThreadKey(trigger)).toBe('trigger:trigger-id');
    expect(buildAgentTriggerThreadKey(trigger)).toBe(
      buildAgentTriggerThreadKey(trigger),
    );
  });
});
