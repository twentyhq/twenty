import { Fragment } from 'react';
import { type ExtendedUIMessage } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { type PendingToolCallResponse } from '../../types/PendingToolCallResponse';
import { groupMessageParts } from '../../utils/agent-chat/groupMessageParts';
import { getInboxThreadUrl } from '../../utils/inbox/getInboxThreadUrl';
import { OtherAppRequestNotice } from './OtherAppRequestNotice';
import { ChatMarkdown } from './ChatMarkdown';
import { ChatSteps } from './ChatSteps';
import { QuestionCard } from './QuestionCard';
import { ToolCallApprovalCard } from './ToolCallApprovalCard';
import { UnsupportedFormNotice } from './UnsupportedFormNotice';

type ChatAssistantMessageProps = {
  message: Pick<ExtendedUIMessage, 'parts' | 'threadId'>;
  isLive: boolean;
  isAnswerableHere: boolean;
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
  isAnswerableHere,
  frontendUrl,
  isAnswerDisabled,
  onAnswer,
}: ChatAssistantMessageProps) => {
  const otherAppNotice = (
    <OtherAppRequestNotice
      url={
        isDefined(message.threadId)
          ? getInboxThreadUrl({ frontendUrl, threadId: message.threadId })
          : frontendUrl
      }
    />
  );

  return (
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
              <Fragment key={block.key}>
                <ToolCallApprovalCard
                  result={block.result}
                  isAnswerDisabled={isAnswerDisabled || !isAnswerableHere}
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
                {!isAnswerableHere &&
                  block.result.status === 'pending' &&
                  otherAppNotice}
              </Fragment>
            );
          case 'form':
            return (
              <UnsupportedFormNotice
                key={block.key}
                frontendUrl={frontendUrl}
              />
            );
          case 'question':
            return (
              <Fragment key={block.key}>
                <QuestionCard
                  question={block.question}
                  status={block.status}
                  answer={block.answer}
                  isAnswerDisabled={isAnswerDisabled || !isAnswerableHere}
                  onAnswer={(response) =>
                    onAnswer({ toolCallId: block.toolCallId, response })
                  }
                />
                {!isAnswerableHere &&
                  block.status === 'pending' &&
                  otherAppNotice}
              </Fragment>
            );
        }
      })}
    </div>
  );
};
