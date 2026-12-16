import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';
import {
  isPausingToolPart,
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AiChatFrontComponentToolPreview } from '@/ai-chat/tool-calls/components/AiChatFrontComponentToolPreview';
import { AiChatPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AiChatPausingToolStatusRenderer';
import { AiChatToolWidget } from '@/ai-chat/tool-calls/components/AiChatToolWidget';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

type AiChatToolPartRendererProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
  frontComponentIdByToolName: Map<string, string>;
  isStreaming: boolean;
};

export const AiChatToolPartRenderer = ({
  toolPart,
  frontComponentIdByToolName,
  isStreaming,
}: AiChatToolPartRendererProps) => {
  const toolName = getToolName(toolPart);

  if (isPausingToolPart(toolPart)) {
    return (
      <AiChatPausingToolStatusRenderer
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
      <AiChatFrontComponentToolPreview
        toolPart={toolPart}
        isStreaming={isStreaming}
      />
    );
  }

  const frontComponentId = frontComponentIdByToolName.get(effectiveToolName);

  return isDefined(frontComponentId) ? (
    <AiChatToolWidget
      toolPart={toolPart}
      frontComponentId={frontComponentId}
      isStreaming={isStreaming}
    />
  ) : null;
};
