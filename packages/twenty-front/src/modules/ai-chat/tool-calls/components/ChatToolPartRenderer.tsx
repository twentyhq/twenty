import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';
import {
  isPausingToolPart,
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { ChatFrontComponentToolPreview } from '@/ai-chat/tool-calls/components/ChatFrontComponentToolPreview';
import { ChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/ChatPausingToolStatusRenderer';
import { ChatToolWidget } from '@/ai-chat/tool-calls/components/ChatToolWidget';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

type AiChatToolPartRendererProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
  frontComponentIdByToolName: Map<string, string>;
  isStreaming: boolean;
};

export const ChatToolPartRenderer = ({
  toolPart,
  frontComponentIdByToolName,
  isStreaming,
}: AiChatToolPartRendererProps) => {
  const toolName = getToolName(toolPart);

  if (isPausingToolPart(toolPart)) {
    return (
      <ChatPausingToolStatusRenderer
        toolPart={toolPart}
        isStreaming={isStreaming}
        isInThread
      />
    );
  }

  const { toolName: effectiveToolName } = unwrapToolInput({
    input: toolPart.input,
    toolName,
  });

  if (effectiveToolName === PREVIEW_FRONT_COMPONENT_TOOL_NAME) {
    return (
      <ChatFrontComponentToolPreview
        toolPart={toolPart}
        isStreaming={isStreaming}
      />
    );
  }

  const frontComponentId = frontComponentIdByToolName.get(effectiveToolName);

  return isDefined(frontComponentId) ? (
    <ChatToolWidget
      toolPart={toolPart}
      frontComponentId={frontComponentId}
      isStreaming={isStreaming}
    />
  ) : null;
};
