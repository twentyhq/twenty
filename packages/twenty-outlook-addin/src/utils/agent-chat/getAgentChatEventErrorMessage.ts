import { type AgentChatSubscriptionEvent } from 'twenty-shared/ai';

import { i18n } from '../../shared/i18n';

const formatRenewalDate = (renewsAt: string) => {
  const renewalDate = new Date(renewsAt);

  if (Number.isNaN(renewalDate.getTime())) {
    return renewsAt;
  }

  return renewalDate.toLocaleDateString(i18n.locale, { dateStyle: 'medium' });
};

const getUserCreditsExhaustedMessage = ({
  isFallingBackToWorkspaceCredits,
  renewsAt,
}: {
  isFallingBackToWorkspaceCredits: boolean;
  renewsAt: string;
}) => {
  const renewalDate = formatRenewalDate(renewsAt);

  if (isFallingBackToWorkspaceCredits) {
    return i18n._(
      'Your AI credits are used up until {renewalDate}; this chat now uses the workspace credits.',
      { renewalDate },
    );
  }

  return i18n._('Your AI credits are used up until {renewalDate}.', {
    renewalDate,
  });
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
      return getUserCreditsExhaustedMessage(event);
    default:
      return null;
  }
};
