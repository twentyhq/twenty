import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';
import {
  isPausingToolPart,
  PREVIEW_FRONT_COMPONENT_TOOL_NAME,
} from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

import { AgentFrontComponentToolPreview } from '@/ai-chat/tool-calls/components/AgentFrontComponentToolPreview';
import { AgentPausingToolStatusRenderer } from '@/ai-chat/tool-calls/components/AgentPausingToolStatusRenderer';
import { AgentToolWidget } from '@/ai-chat/tool-calls/components/AgentToolWidget';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

type AgentToolPartRendererProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
  frontComponentIdByToolName: Map<string, string>;
  isStreaming: boolean;
};

export const AgentToolPartRenderer = ({
  toolPart,
  frontComponentIdByToolName,
  isStreaming,
}: AgentToolPartRendererProps) => {
  const toolName = getToolName(toolPart);

  if (isPausingToolPart(toolPart)) {
    return (
      <AgentPausingToolStatusRenderer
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
      <AgentFrontComponentToolPreview
        toolPart={toolPart}
        isStreaming={isStreaming}
      />
    );
  }

  const frontComponentId = frontComponentIdByToolName.get(effectiveToolName);

  return isDefined(frontComponentId) ? (
    <AgentToolWidget
      toolPart={toolPart}
      frontComponentId={frontComponentId}
      isStreaming={isStreaming}
    />
  ) : null;
};
