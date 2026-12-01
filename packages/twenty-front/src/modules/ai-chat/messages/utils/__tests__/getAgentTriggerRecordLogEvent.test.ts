import { isDefined } from 'twenty-shared/utils';

import { AGENT_TRIGGER_RECORD_LOG_EVENTS } from '@/ai-chat/messages/constants/AgentTriggerRecordLogEvents';
import { getAgentTriggerRecordLogEvent } from '@/ai-chat/messages/utils/getAgentTriggerRecordLogEvent';
import { LOG_CONSOLE_RECORD_ACTIONS } from '@/log-console/constants/LogConsoleRecordActions';

describe('getAgentTriggerRecordLogEvent', () => {
  it('maps every action to an event the Log console knows', () => {
    const unknownEvents = Object.values(AGENT_TRIGGER_RECORD_LOG_EVENTS).filter(
      (event) =>
        !isDefined(event) || !isDefined(LOG_CONSOLE_RECORD_ACTIONS[event]),
    );

    expect(unknownEvents).toEqual([]);
  });

  it('maps a trigger action to its Log console event', () => {
    expect(
      getAgentTriggerRecordLogEvent({ eventAction: 'updated', hasDiff: true }),
    ).toBe('Object Record Updated');
  });

  it('keeps an upsert with changes as an upsert', () => {
    expect(
      getAgentTriggerRecordLogEvent({ eventAction: 'upserted', hasDiff: true }),
    ).toBe('Object Record Upserted');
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
