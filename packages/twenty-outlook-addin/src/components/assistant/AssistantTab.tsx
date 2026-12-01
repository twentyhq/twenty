import { IconButton } from 'twenty-ui/components/input';
import { IconMail, IconPlus } from 'twenty-ui/icon';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChat } from '../../hooks/useAgentChat';
import { useOpenEmailSubject } from '../../hooks/useOpenEmailSubject';
import { i18n } from '../../shared/i18n';
import { AssistantIntro } from './AssistantIntro';
import { ChatComposer } from './ChatComposer';
import { ChatMessageList } from './ChatMessageList';

type AssistantTabProps = {
  chat: Pick<
    AgentChat,
    | 'messages'
    | 'liveMessageId'
    | 'status'
    | 'errorMessage'
    | 'sendMessage'
    | 'answerPendingToolCall'
    | 'startNewChat'
  >;
  frontendUrl: string;
};

export const AssistantTab = ({ chat, frontendUrl }: AssistantTabProps) => {
  const {
    messages,
    liveMessageId,
    status,
    errorMessage,
    sendMessage,
    answerPendingToolCall,
    startNewChat,
  } = chat;
  const openEmailSubject = useOpenEmailSubject();

  const isBusy = status !== 'idle';
  // Covers the wait after an approval too, when the last message is still the assistant's card
  const isWaitingForReply = isBusy && !isDefined(liveMessageId);

  return (
    <div className="assistant-tab">
      {messages.length === 0 && (
        <AssistantIntro
          isDisabled={isBusy}
          onSelectSkillChip={({ prompt, modelId }) =>
            void sendMessage({ text: prompt, modelId })
          }
        />
      )}
      {messages.length > 0 && (
        <ChatMessageList
          messages={messages}
          liveMessageId={liveMessageId}
          isWaitingForReply={isWaitingForReply}
          isAnswerDisabled={isBusy}
          frontendUrl={frontendUrl}
          onAnswer={({ toolCallId, response }) =>
            void answerPendingToolCall({ toolCallId, response })
          }
        />
      )}
      {isDefined(errorMessage) && (
        <p className="error-message assistant-error" role="alert">
          {errorMessage}
        </p>
      )}
      <div className="assistant-footer">
        <div className="assistant-footer-bar">
          {isDefined(openEmailSubject) && (
            <div className="assistant-email-context muted">
              <IconMail size={14} />
              <span>{openEmailSubject}</span>
            </div>
          )}
          {messages.length > 0 && (
            <IconButton
              variant="ghost"
              size="sm"
              aria-label={i18n._('New chat')}
              tooltip={i18n._('New chat')}
              disabled={isBusy}
              onClick={startNewChat}
            >
              <IconPlus />
            </IconButton>
          )}
        </div>
        <ChatComposer
          isDisabled={isBusy}
          onSend={(text) => sendMessage({ text })}
        />
      </div>
    </div>
  );
};
