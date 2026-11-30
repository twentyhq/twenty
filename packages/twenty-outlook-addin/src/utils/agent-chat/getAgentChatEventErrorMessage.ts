import { type AgentChatSubscriptionEvent } from 'twenty-shared/ai';

import { i18n } from '../../shared/i18n';

export const getAgentChatEventErrorMessage = (
  event: AgentChatSubscriptionEvent,
): string | null => {
  switch (event.type) {
    case 'stream-error':
      return event.message;
    case 'credits-exhausted':
      return i18n._('Chat stopped: this workspace has no AI credits left.');
    default:
      return null;
  }
};
