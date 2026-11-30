import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { type PendingToolCallResponse } from '../../types/PendingToolCallResponse';
import { groupMessageParts } from '../../utils/agent-chat/groupMessageParts';
import { ChatMarkdown } from './ChatMarkdown';
import { ChatSteps } from './ChatSteps';
import { QuestionCard } from './QuestionCard';
import { ToolCallApprovalCard } from './ToolCallApprovalCard';

type ChatAssistantMessageProps = {
  message: ExtendedUIMessage;
  isLive: boolean;
  frontendUrl: string;
  isAnswerDisabled: boolean;
  onAnswer: (toolCallId: string, response: PendingToolCallResponse) => void;
};

export const ChatAssistantMessage = ({
  message,
  isLive,
  frontendUrl,
  isAnswerDisabled,
  onAnswer,
}: ChatAssistantMessageProps) => (
  <div className="chat-message chat-message-assistant">
    {groupMessageParts(message.parts).map((block) => {
      switch (block.type) {
        case 'text':
          return (
            <ChatMarkdown
              key={block.key}
              text={block.text}
              frontendUrl={frontendUrl}
            />
          );
        case 'steps':
          return (
            <ChatSteps key={block.key} steps={block.steps} isLive={isLive} />
          );
        case 'approval':
          return (
            <ToolCallApprovalCard
              key={block.key}
              result={block.result}
              isAnswerDisabled={isAnswerDisabled}
              onApprove={() =>
                onAnswer(block.toolCallId, { decision: 'approve' })
              }
              onReject={() =>
                onAnswer(block.toolCallId, { decision: 'reject' })
              }
            />
          );
        case 'question':
          return (
            <QuestionCard
              key={block.key}
              question={block.question}
              status={block.status}
              answer={block.answer}
              isAnswerDisabled={isAnswerDisabled}
              onAnswer={(response) => onAnswer(block.toolCallId, response)}
            />
          );
      }
    })}
  </div>
);
