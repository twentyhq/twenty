import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { type IconComponent, IconTool } from 'twenty-ui/icon';

import { NATIVE_TOOL_ICONS } from '@/ai/constants/NativeToolIcons';
import { RECORD_TOOL_OPERATION_ICONS } from '@/ai/constants/RecordToolOperationIcons';
import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { type ToolInput } from '@/ai/types/ToolInput';
import { getRecordToolOperation } from '@/ai/utils/tool-display/getRecordToolOperation';
import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

export const getToolIcon = ({
  input,
  toolName,
  indexByName,
  icons,
}: {
  input: ToolInput;
  toolName: string;
  indexByName: ToolDisplayContext['indexByName'];
  icons: Record<string, IconComponent>;
}): IconComponent => {
  const unwrappedToolCall = unwrapToolInput({ input, toolName });
  const recordToolOperation = getRecordToolOperation({
    ...unwrappedToolCall,
    indexByName,
  });

  if (isDefined(recordToolOperation)) {
    return RECORD_TOOL_OPERATION_ICONS[recordToolOperation.operation];
  }

  const indexIconName = indexByName.get(unwrappedToolCall.toolName)?.icon;

  const indexIcon = isNonEmptyString(indexIconName)
    ? icons[indexIconName]
    : undefined;

  return (
    indexIcon ?? NATIVE_TOOL_ICONS.get(unwrappedToolCall.toolName) ?? IconTool
  );
};
