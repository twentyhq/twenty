import { useEffect, useRef } from 'react';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { Loader } from 'twenty-ui/primitives/feedback';

import { i18n } from '../../shared/i18n';
import { ChatAssistantMessage } from './ChatAssistantMessage';
import { ChatUserMessage } from './ChatUserMessage';

type ChatMessageListProps = {
  messages: ExtendedUIMessage[];
  liveMessageId: string | null;
  isWaitingForReply: boolean;
  isAnswerDisabled: boolean;
  onApprove: (toolCallId: string) => void;
  onReject: (toolCallId: string) => void;
};

export const ChatMessageList = ({
  messages,
  liveMessageId,
  isWaitingForReply,
  isAnswerDisabled,
  onApprove,
  onReject,
}: ChatMessageListProps) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, isWaitingForReply]);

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
            isAnswerDisabled={isAnswerDisabled}
            onApprove={onApprove}
            onReject={onReject}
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
