import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { Loader } from 'twenty-ui/primitives/feedback';
import { isDefined } from 'twenty-shared/utils';

import { useFollowLatestContent } from '../../hooks/useFollowLatestContent';
import { i18n } from '../../shared/i18n';
import { type PendingToolCallResponse } from '../../types/PendingToolCallResponse';
import { getAddinAnswerableTurnIds } from '../../utils/agent-chat/getAddinAnswerableTurnIds';
import { getAccessTokenApplicationId } from '../../utils/getAccessTokenApplicationId';
import { readStoredSession } from '../../utils/sessionStore';
import { ChatAssistantMessage } from './ChatAssistantMessage';
import { ChatUserMessage } from './ChatUserMessage';

type ChatMessageListProps = {
  messages: ExtendedUIMessage[];
  liveMessageId: string | null;
  isWaitingForReply: boolean;
  frontendUrl: string;
  isAnswerDisabled: boolean;
  onAnswer: (answer: {
    toolCallId: string;
    response: PendingToolCallResponse;
  }) => void;
};

export const ChatMessageList = ({
  messages,
  liveMessageId,
  isWaitingForReply,
  frontendUrl,
  isAnswerDisabled,
  onAnswer,
}: ChatMessageListProps) => {
  const storedSession = readStoredSession();
  const answerableTurnIds = getAddinAnswerableTurnIds({
    messages,
    addinApplicationId: isDefined(storedSession)
      ? getAccessTokenApplicationId(storedSession.accessToken)
      : null,
  });
  const endRef = useFollowLatestContent<HTMLDivElement>({
    turnKey: `${messages.length}-${isWaitingForReply}`,
    contentKey: messages,
  });

  return (
    <div className="chat-message-list">
      {messages.map((message) =>
        message.role === 'user' ? (
          <ChatUserMessage key={message.id} message={message} />
        ) : (
          <ChatAssistantMessage
            key={message.id}
            message={message}
            isLive={message.id === liveMessageId}
            // A reply still streaming belongs to a turn this pane just started
            isAnswerableHere={
              !isDefined(message.metadata?.turnId) ||
              answerableTurnIds.has(message.metadata.turnId)
            }
            frontendUrl={frontendUrl}
            isAnswerDisabled={isAnswerDisabled}
            onAnswer={onAnswer}
          />
        ),
      )}
      {isWaitingForReply && (
        <div className="chat-thinking" role="status">
          <Loader />
          <span className="muted">{i18n._('Thinking…')}</span>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
};
