import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { Loader } from 'twenty-ui/primitives/feedback';

import { useFollowLatestContent } from '../../hooks/useFollowLatestContent';
import { i18n } from '../../shared/i18n';
import { type PendingToolCallResponse } from '../../types/PendingToolCallResponse';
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
  const endRef = useFollowLatestContent<HTMLDivElement>({
    turnKey: `${messages.length}-${isWaitingForReply}`,
    contentKey: messages,
  });

  return (
    <div className="chat-message-list" aria-live="polite">
      {messages.map((message) =>
        message.role === 'user' ? (
          <ChatUserMessage key={message.id} message={message} />
        ) : (
          <ChatAssistantMessage
            key={message.id}
            message={message}
            isLive={message.id === liveMessageId}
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
