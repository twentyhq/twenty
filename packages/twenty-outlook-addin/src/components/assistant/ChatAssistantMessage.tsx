import { type ExtendedUIMessage } from 'twenty-shared/ai';

import { groupMessageParts } from '../../utils/agent-chat/groupMessageParts';
import { ChatMarkdown } from './ChatMarkdown';
import { ChatSteps } from './ChatSteps';
import { ToolCallApprovalCard } from './ToolCallApprovalCard';

type ChatAssistantMessageProps = {
  message: ExtendedUIMessage;
  isLive: boolean;
  isAnswerDisabled: boolean;
  onApprove: (toolCallId: string) => void;
  onReject: (toolCallId: string) => void;
};

export const ChatAssistantMessage = ({
  message,
  isLive,
  isAnswerDisabled,
  onApprove,
  onReject,
}: ChatAssistantMessageProps) => (
  <div className="chat-message chat-message-assistant">
    {groupMessageParts(message.parts).map((block) => {
      switch (block.type) {
        case 'text':
          return <ChatMarkdown key={block.key} text={block.text} />;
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
              onApprove={() => onApprove(block.toolCallId)}
              onReject={() => onReject(block.toolCallId)}
            />
          );
      }
    })}
  </div>
);
