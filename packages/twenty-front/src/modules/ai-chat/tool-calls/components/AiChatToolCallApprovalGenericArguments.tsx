import { type FrontComponentToolCallStatus } from 'twenty-sdk/front-component';
import { isDefined } from 'twenty-shared/utils';

import { AiChatToolCallApprovalArgumentsEditor } from '@/ai-chat/tool-calls/components/AiChatToolCallApprovalArgumentsEditor';
import { AiChatToolFrontComponent } from '@/ai-chat/tool-calls/components/AiChatToolFrontComponent';
import { useFrontComponentIdByToolName } from '@/ai-chat/tool-calls/hooks/useFrontComponentIdByToolName';

type AiChatToolCallApprovalGenericArgumentsProps = {
  toolCallId: string;
  toolName: string;
  toolArguments: Record<string, unknown>;
  status: FrontComponentToolCallStatus;
  output?: Record<string, unknown>;
  errorText?: string;
};

export const AiChatToolCallApprovalGenericArguments = ({
  toolCallId,
  toolName,
  toolArguments,
  status,
  output,
  errorText,
}: AiChatToolCallApprovalGenericArgumentsProps) => {
  const toolFrontComponentId = useFrontComponentIdByToolName().get(toolName);

  const argumentsEditor = (
    <AiChatToolCallApprovalArgumentsEditor
      defaultArguments={toolArguments}
      readonly
      onChange={() => {}}
    />
  );

  if (!isDefined(toolFrontComponentId)) {
    return argumentsEditor;
  }

  return (
    <AiChatToolFrontComponent
      frontComponentId={toolFrontComponentId}
      toolCall={{
        toolCallId,
        toolName,
        status,
        input: toolArguments,
        output,
        errorText,
      }}
      unavailableFallback={argumentsEditor}
      errorFallback={argumentsEditor}
    />
  );
};
