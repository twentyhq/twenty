import { getDisplayedToolName } from '@/ai/utils/tool-display/getDisplayedToolName';
import { type DynamicToolUIPart, type ToolUIPart } from 'ai';
import { PREVIEW_FRONT_COMPONENT_TOOL_NAME } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';

export const shouldToolPartRenderStandalone = ({
  toolPart,
  frontComponentId,
}: {
  toolPart: ToolUIPart | DynamicToolUIPart;
  frontComponentId?: string;
}): boolean =>
  toolPart.state !== 'input-streaming' &&
  (isDefined(frontComponentId) ||
    getDisplayedToolName(toolPart) === PREVIEW_FRONT_COMPONENT_TOOL_NAME);
