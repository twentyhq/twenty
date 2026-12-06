import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';
import { type DynamicToolUIPart, getToolName, type ToolUIPart } from 'ai';
import { PREVIEW_FRONT_COMPONENT_TOOL_NAME } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

export const shouldToolPartRenderStandalone = ({
  toolPart,
  frontComponentId,
  isFrontComponentPreviewEnabled = false,
}: {
  toolPart: ToolUIPart | DynamicToolUIPart;
  frontComponentId?: string;
  isFrontComponentPreviewEnabled?: boolean;
}): boolean =>
  (isDefined(frontComponentId) ||
    (isFrontComponentPreviewEnabled &&
      unwrapToolInput({
        input: toolPart.input,
        toolName: getToolName(toolPart),
      }).toolName === PREVIEW_FRONT_COMPONENT_TOOL_NAME)) &&
  toolPart.state !== 'input-streaming';
