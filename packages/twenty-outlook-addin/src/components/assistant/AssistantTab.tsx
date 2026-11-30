import { IconButton } from 'twenty-ui/components/input';
import { IconMail, IconPlus, IconSparkles } from 'twenty-ui/icon';
import { isDefined } from 'twenty-shared/utils';

import { type AgentChat } from '../../hooks/useAgentChat';
import { useOpenEmailSubject } from '../../hooks/useOpenEmailSubject';
import { i18n } from '../../shared/i18n';
import { EmptyState } from '../EmptyState';
import { ChatComposer } from './ChatComposer';
import { ChatMessageList } from './ChatMessageList';
import { SkillChips } from './SkillChips';

type AssistantTabProps = {
  chat: AgentChat;
};

export const AssistantTab = ({ chat }: AssistantTabProps) => {
  const {
    messages,
    liveMessageId,
    status,
    errorMessage,
    sendMessage,
    answerApproval,
    startNewChat,
  } = chat;
  const openEmailSubject = useOpenEmailSubject();

  const isBusy = status !== 'idle';
  const lastMessage = messages.at(-1);
  const isWaitingForReply = isBusy && lastMessage?.role !== 'assistant';

  return (
    <div className="assistant-tab">
      {messages.length === 0 ? (
        <div className="assistant-intro">
          <EmptyState
            icon={<IconSparkles />}
            title={i18n._('Assistant')}
            description={i18n._(
              'Ask your Twenty agent about this email and its sender.',
            )}
          />
          <SkillChips
            isDisabled={isBusy}
            onSelect={({ prompt, modelId }) =>
              void sendMessage(prompt, modelId)
            }
          />
        </div>
      ) : (
        <ChatMessageList
          messages={messages}
          liveMessageId={liveMessageId}
          isWaitingForReply={isWaitingForReply}
          isAnswerDisabled={isBusy}
          onApprove={(toolCallId) =>
            void answerApproval(toolCallId, { decision: 'approve' })
          }
          onReject={(toolCallId) =>
            void answerApproval(toolCallId, { decision: 'reject' })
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
          onSend={(text) => void sendMessage(text)}
        />
      </div>
    </div>
  );
};
