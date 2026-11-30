import { getAgentTriggerRecordLogEvent } from '@/ai-chat/messages/utils/getAgentTriggerRecordLogEvent';

describe('getAgentTriggerRecordLogEvent', () => {
  it('maps a trigger action to its Log console event', () => {
    expect(
      getAgentTriggerRecordLogEvent({ eventAction: 'updated', hasDiff: true }),
    ).toBe('Object Record Updated');
  });

  it('shows an upsert without changes as a creation', () => {
    expect(
      getAgentTriggerRecordLogEvent({
        eventAction: 'upserted',
        hasDiff: false,
      }),
    ).toBe('Object Record Created');
  });

  it('has no event for an unknown or missing action', () => {
    expect(
      getAgentTriggerRecordLogEvent({
        eventAction: 'archived',
        hasDiff: false,
      }),
    ).toBeUndefined();
    expect(
      getAgentTriggerRecordLogEvent({ eventAction: undefined, hasDiff: false }),
    ).toBeUndefined();
  });
});
