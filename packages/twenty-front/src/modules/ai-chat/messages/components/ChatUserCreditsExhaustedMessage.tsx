import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { ChatErrorMessage } from '@/ai-chat/components/ChatErrorMessage';
import { useAiChatUserCreditsUsage } from '@/ai-chat/usage/hooks/useAiChatUserCreditsUsage';
import { useCanRetryCurrentAiChatTurn } from '@/ai-chat/messages/hooks/useCanRetryCurrentAiChatTurn';
import { useRetryAiChatMessage } from '@/ai-chat/messages/hooks/useRetryAiChatMessage';
import { type AiChatError } from '@/ai-chat/types/AiChatError';

type AiChatUserCreditsExhaustedMessageProps = {
  error: AiChatError;
};

export const ChatUserCreditsExhaustedMessage = ({
  error,
}: AiChatUserCreditsExhaustedMessageProps) => {
  const { t } = useLingui();

  const { retryChatMessage } = useRetryAiChatMessage();
  const canRetry = useCanRetryCurrentAiChatTurn();

  const { userCreditsUsage } = useAiChatUserCreditsUsage();

  const canSpendCredits =
    isDefined(userCreditsUsage) &&
    (!userCreditsUsage.isExhausted ||
      userCreditsUsage.isFallingBackToWorkspaceCredits);

  return (
    <ChatErrorMessage
      error={error}
      hint={
        userCreditsUsage?.isExhausted
          ? t`AI credits renew in ${plural(userCreditsUsage.daysUntilReset, { one: '# day', other: '# days' })}.`
          : undefined
      }
      onRetry={canRetry && canSpendCredits ? retryChatMessage : undefined}
    />
  );
};
