import { ChatApiKeyNotConfiguredMessage } from '@/ai-chat/components/ChatApiKeyNotConfiguredMessage';
import { ChatErrorMessage } from '@/ai-chat/components/ChatErrorMessage';
import { ChatQuotaLimitExhaustedMessage } from '@/ai-chat/usage/components/ChatQuotaLimitExhaustedMessage';
import { ChatUserCreditsExhaustedMessage } from '@/ai-chat/messages/components/ChatUserCreditsExhaustedMessage';
import { useCanRetryCurrentAiChatTurn } from '@/ai-chat/messages/hooks/useCanRetryCurrentAiChatTurn';
import { useRetryAiChatMessage } from '@/ai-chat/messages/hooks/useRetryAiChatMessage';
import { type AiChatError } from '@/ai-chat/types/AiChatError';
import { AiChatErrorCode } from '@/ai-chat/utils/aiChatErrorCode';
import { getAiChatQuotaExhaustedKind } from '@/ai-chat/usage/utils/getAiChatQuotaExhaustedKind';
import { isAiChatCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatCreditsExhaustedError';
import { isAiChatUserCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatUserCreditsExhaustedError';
import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';

type AiChatErrorRendererProps = {
  error: AiChatError;
};

export const ChatErrorRenderer = ({ error }: AiChatErrorRendererProps) => {
  const { retryChatMessage } = useRetryAiChatMessage();
  const canRetry = useCanRetryCurrentAiChatTurn();

  if (isAiChatCreditsExhaustedError(error)) {
    return null;
  }

  if (isGraphqlErrorOfType(error, AiChatErrorCode.API_KEY_NOT_CONFIGURED)) {
    return <ChatApiKeyNotConfiguredMessage />;
  }

  if (
    isGraphqlErrorOfType(error, AiChatErrorCode.CONTEXT_WINDOW_EXCEEDED) ||
    isGraphqlErrorOfType(error, AiChatErrorCode.CONNECTION_LOST)
  ) {
    return <ChatErrorMessage error={error} />;
  }

  if (isAiChatUserCreditsExhaustedError(error)) {
    return <ChatUserCreditsExhaustedMessage error={error} />;
  }

  if (getAiChatQuotaExhaustedKind(error) === 'limit') {
    return <ChatQuotaLimitExhaustedMessage error={error} />;
  }

  return (
    <ChatErrorMessage
      error={error}
      onRetry={canRetry ? retryChatMessage : undefined}
    />
  );
};
