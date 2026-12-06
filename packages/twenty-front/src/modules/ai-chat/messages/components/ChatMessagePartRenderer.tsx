import { isToolUIPart } from 'ai';
import { type ExtendedUIMessagePart } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { CodeExecutionDisplay } from '@/ai-chat/message-content/components/CodeExecutionDisplay';
import { LazyMarkdownContent } from '@/ai-chat/message-content/components/LazyMarkdownRenderer';
import { AiCompactionIndicator } from '@/ai-chat/messages/components/AiCompactionIndicator';
import { AgentToolPartRenderer } from '@/ai-chat/tool-calls/components/AgentToolPartRenderer';

type ChatMessagePartRendererProps = {
  part: ExtendedUIMessagePart;
  frontComponentIdByToolName: Map<string, string>;
  isStreaming: boolean;
  isUserMessage?: boolean;
};

export const ChatMessagePartRenderer = ({
  part,
  frontComponentIdByToolName,
  isStreaming,
  isUserMessage,
}: ChatMessagePartRendererProps) => {
  const displayMode = isUserMessage ? 'bubble' : 'chat';

  switch (part.type) {
    case 'text':
      return (
        <LazyMarkdownContent
          text={part.text}
          displayMode={isDefined(isUserMessage) ? displayMode : 'default'}
        />
      );
    case 'data-compaction':
      return <AiCompactionIndicator />;
    case 'data-code-execution':
      return (
        <CodeExecutionDisplay
          code={part.data.code}
          stdout={part.data.stdout}
          stderr={part.data.stderr}
          exitCode={part.data.exitCode}
          files={part.data.files}
          isRunning={
            part.data.state === 'running' || part.data.state === 'pending'
          }
        />
      );
    default:
      return isToolUIPart(part) ? (
        <AgentToolPartRenderer
          toolPart={part}
          frontComponentIdByToolName={frontComponentIdByToolName}
          isStreaming={isStreaming}
        />
      ) : null;
  }
};
