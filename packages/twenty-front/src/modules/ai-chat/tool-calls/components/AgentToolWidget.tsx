import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';

import { AgentToolFrontComponent } from '@/ai-chat/tool-calls/components/AgentToolFrontComponent';
import { ThinkingToolStepRow } from '@/ai-chat/thinking-steps/components/ThinkingToolStepRow';
import { isThinkingStepPartActive } from '@/ai-chat/thinking-steps/utils/isThinkingStepPartActive';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

type AgentToolWidgetProps = {
  toolPart: ToolUIPart | DynamicToolUIPart;
  frontComponentId: string;
  isStreaming: boolean;
};

export const AgentToolWidget = ({
  toolPart,
  frontComponentId,
  isStreaming,
}: AgentToolWidgetProps) => {
  const { toolName, toolInput } = unwrapToolInput({
    input: toolPart.input,
    toolName: getToolName(toolPart),
  });

  const toolCall = {
    toolCallId: toolPart.toolCallId,
    toolName,
    status: toolPart.state,
    input: toolInput as Record<string, unknown> | undefined,
    output:
      toolPart.state === 'output-available'
        ? (toolPart.output as Record<string, unknown> | undefined)
        : undefined,
    errorText:
      toolPart.state === 'output-error' ? toolPart.errorText : undefined,
  };

  return (
    <AgentToolFrontComponent
      frontComponentId={frontComponentId}
      toolCall={toolCall}
      unavailableFallback={
        <ThinkingToolStepRow
          part={toolPart}
          isActive={isThinkingStepPartActive(toolPart, isStreaming)}
        />
      }
    />
  );
};
