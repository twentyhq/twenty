import { type AgentChatSubscriptionEvent } from 'twenty-shared/ai';

import { i18n } from '../../shared/i18n';

const formatRenewalDate = (renewsAt: string) => {
  const renewalDate = new Date(renewsAt);

  return Number.isNaN(renewalDate.getTime())
    ? renewsAt
    : renewalDate.toLocaleDateString(i18n.locale, { dateStyle: 'medium' });
};

export const getAgentChatEventErrorMessage = (
  event: AgentChatSubscriptionEvent,
): string | null => {
  switch (event.type) {
    case 'stream-error':
      return event.message;
    case 'credits-exhausted':
      return i18n._('Chat stopped: this workspace has no AI credits left.');
    case 'user-credits-exhausted':
      return event.isFallingBackToWorkspaceCredits
        ? i18n._(
            'Your AI credits are used up until {renewalDate}; this chat now uses the workspace credits.',
            { renewalDate: formatRenewalDate(event.renewsAt) },
          )
        : i18n._('Your AI credits are used up until {renewalDate}.', {
            renewalDate: formatRenewalDate(event.renewsAt),
          });
    default:
      return null;
  }
};
