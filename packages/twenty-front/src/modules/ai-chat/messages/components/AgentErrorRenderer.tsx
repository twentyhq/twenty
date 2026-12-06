import { AiApiKeyNotConfiguredMessage } from '@/ai-chat/components/AiApiKeyNotConfiguredMessage';
import { ChatErrorMessage } from '@/ai-chat/components/ChatErrorMessage';
import { AiQuotaLimitExhaustedMessage } from '@/ai-chat/usage/components/AiQuotaLimitExhaustedMessage';
import { AiUserCreditsExhaustedMessage } from '@/ai-chat/messages/components/AiUserCreditsExhaustedMessage';
import { useCanRetryCurrentAiChatTurn } from '@/ai-chat/messages/hooks/useCanRetryCurrentAiChatTurn';
import { useRetryAiChatMessage } from '@/ai-chat/messages/hooks/useRetryAiChatMessage';
import { type AiChatError } from '@/ai-chat/types/AiChatError';
import { AiChatErrorCode } from '@/ai-chat/utils/aiChatErrorCode';
import { getAiChatQuotaExhaustedKind } from '@/ai-chat/usage/utils/getAiChatQuotaExhaustedKind';
import { isAiChatCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatCreditsExhaustedError';
import { isAiChatUserCreditsExhaustedError } from '@/ai-chat/usage/utils/isAiChatUserCreditsExhaustedError';
import { isGraphqlErrorOfType } from '~/utils/is-graphql-error-of-type.util';

type AgentErrorRendererProps = {
  error: AiChatError;
};

export const AgentErrorRenderer = ({ error }: AgentErrorRendererProps) => {
  const { retryChatMessage } = useRetryAiChatMessage();
  const canRetry = useCanRetryCurrentAiChatTurn();

  if (isAiChatCreditsExhaustedError(error)) {
    return null;
  }

  if (isGraphqlErrorOfType(error, AiChatErrorCode.API_KEY_NOT_CONFIGURED)) {
    return <AiApiKeyNotConfiguredMessage />;
  }

  if (
    isGraphqlErrorOfType(error, AiChatErrorCode.CONTEXT_WINDOW_EXCEEDED) ||
    isGraphqlErrorOfType(error, AiChatErrorCode.CONNECTION_LOST)
  ) {
    return <ChatErrorMessage error={error} />;
  }

  if (isAiChatUserCreditsExhaustedError(error)) {
    return <AiUserCreditsExhaustedMessage error={error} />;
  }

  if (getAiChatQuotaExhaustedKind(error) === 'limit') {
    return <AiQuotaLimitExhaustedMessage error={error} />;
  }

  return (
    <ChatErrorMessage
      error={error}
      onRetry={canRetry ? retryChatMessage : undefined}
    />
  );
};
