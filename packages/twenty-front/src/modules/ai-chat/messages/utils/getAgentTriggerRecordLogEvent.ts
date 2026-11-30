import { isDefined } from 'twenty-shared/utils';

import { AGENT_TRIGGER_RECORD_LOG_EVENTS } from '@/ai-chat/messages/constants/AgentTriggerRecordLogEvents';

export const getAgentTriggerRecordLogEvent = ({
  eventAction,
  hasDiff,
}: {
  eventAction: string | undefined;
  hasDiff: boolean;
}): string | undefined => {
  if (!isDefined(eventAction)) {
    return undefined;
  }

  if (eventAction === 'upserted' && !hasDiff) {
    return AGENT_TRIGGER_RECORD_LOG_EVENTS.created;
  }

  return AGENT_TRIGGER_RECORD_LOG_EVENTS[eventAction];
};
