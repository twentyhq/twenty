import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type PendingToolCallResponse } from '../../types/PendingToolCallResponse';
import { groupMessageParts } from '../../utils/agent-chat/groupMessageParts';
import { ChatMarkdown } from './ChatMarkdown';
import { ChatSteps } from './ChatSteps';
import { QuestionCard } from './QuestionCard';
import { ToolCallApprovalCard } from './ToolCallApprovalCard';
import { UnsupportedFormNotice } from './UnsupportedFormNotice';

type ChatAssistantMessageProps = {
  message: Pick<ExtendedUIMessage, 'parts'>;
  isLive: boolean;
  frontendUrl: string;
  isAnswerDisabled: boolean;
  onAnswer: (answer: {
    toolCallId: string;
    response: PendingToolCallResponse;
  }) => void;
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
              onApprove={(toolName) =>
                onAnswer({
                  toolCallId: block.toolCallId,
                  response: isDefined(toolName)
                    ? { decision: 'approve', toolName }
                    : { decision: 'approve' },
                })
              }
              onReject={(feedback) =>
                onAnswer({
                  toolCallId: block.toolCallId,
                  response: isDefined(feedback)
                    ? { decision: 'reject', feedback }
                    : { decision: 'reject' },
                })
              }
            />
          );
        case 'form':
          return (
            <UnsupportedFormNotice key={block.key} frontendUrl={frontendUrl} />
          );
        case 'question':
          return (
            <QuestionCard
              key={block.key}
              question={block.question}
              status={block.status}
              answer={block.answer}
              isAnswerDisabled={isAnswerDisabled}
              onAnswer={(response) =>
                onAnswer({ toolCallId: block.toolCallId, response })
              }
            />
          );
      }
    })}
  </div>
);
