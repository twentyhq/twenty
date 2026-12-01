import { IconButton } from 'twenty-ui/components/input';
import { Button } from 'twenty-ui/primitives/input';
import { IconHistory, IconInbox, IconMail, IconPlus } from 'twenty-ui/icon';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChat } from '../../hooks/useAgentChat';
import { useOpenEmailSubject } from '../../hooks/useOpenEmailSubject';
import { i18n } from '../../shared/i18n';
import { AssistantIntro } from './AssistantIntro';
import { ChatHistory } from './ChatHistory';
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
    | 'inboxContext'
    | 'isEmailContextPaused'
    | 'addOpenEmailContext'
    | 'openConversation'
  >;
  frontendUrl: string;
  isHistoryOpen: boolean;
  onHistoryOpenChange: (isOpen: boolean) => void;
};

export const AssistantTab = ({
  chat,
  frontendUrl,
  isHistoryOpen,
  onHistoryOpenChange,
}: AssistantTabProps) => {
  const {
    messages,
    liveMessageId,
    status,
    errorMessage,
    sendMessage,
    answerPendingToolCall,
    startNewChat,
    inboxContext,
    isEmailContextPaused,
    addOpenEmailContext,
    openConversation,
  } = chat;
  const openEmailSubject = useOpenEmailSubject();

  const openPastConversation = (threadId: string) => {
    onHistoryOpenChange(false);
    void openConversation(threadId);
  };

  const startFreshChat = () => {
    onHistoryOpenChange(false);
    startNewChat();
  };

  const isBusy = status !== 'idle';
  // Covers the wait after an approval too, when the last message is still the assistant's card
  const isWaitingForReply = isBusy && !isDefined(liveMessageId);

  return (
    <div className="assistant-tab">
      {isHistoryOpen && (
        <ChatHistory
          isDisabled={isBusy}
          onOpenConversation={openPastConversation}
        />
      )}
      {!isHistoryOpen && messages.length === 0 && (
        <AssistantIntro
          inboxContext={inboxContext}
          isDisabled={isBusy}
          onSelectSkillChip={({ prompt, modelId }) =>
            void sendMessage({ text: prompt, modelId })
          }
        />
      )}
      {!isHistoryOpen && messages.length > 0 && (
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
          {isDefined(inboxContext) && (
            <div className="assistant-email-context muted">
              <IconInbox size={14} />
              <span>{inboxContext.title ?? i18n._('Untitled chat')}</span>
              <a href={inboxContext.url} target="_blank" rel="noreferrer">
                {i18n._('Open in Twenty')}
              </a>
            </div>
          )}
          {!isDefined(inboxContext) &&
            !isEmailContextPaused &&
            isDefined(openEmailSubject) && (
              <div className="assistant-email-context muted">
                <IconMail size={14} />
                <span>{openEmailSubject}</span>
              </div>
            )}
          {!isDefined(inboxContext) &&
            isEmailContextPaused &&
            isDefined(openEmailSubject) && (
              <Button
                variant="ghost"
                size="sm"
                startIcon={<IconMail />}
                disabled={isBusy}
                onClick={addOpenEmailContext}
              >
                {i18n._('Use the open email')}
              </Button>
            )}
          <div className="assistant-footer-actions">
            <IconButton
              variant="ghost"
              size="sm"
              aria-label={i18n._('Chat history')}
              aria-pressed={isHistoryOpen}
              tooltip={i18n._('Chat history')}
              onClick={() => onHistoryOpenChange(!isHistoryOpen)}
            >
              <IconHistory />
            </IconButton>
            {(messages.length > 0 || isDefined(inboxContext)) && (
              <IconButton
                variant="ghost"
                size="sm"
                aria-label={i18n._('New chat')}
                tooltip={i18n._('New chat')}
                disabled={isBusy}
                onClick={startFreshChat}
              >
                <IconPlus />
              </IconButton>
            )}
          </div>
        </div>
        <ChatComposer
          isDisabled={isBusy}
          onSend={(text) => {
            onHistoryOpenChange(false);

            return sendMessage({ text });
          }}
        />
      </div>
    </div>
  );
};
