import { GENERIC_RECORD_TOOL_OPERATION_BY_NAME } from 'twenty-shared/ai';
import { isDefined } from 'twenty-shared/utils';
import { z } from 'zod';

import { type RecordToolOperation } from '@/ai/types/RecordToolOperation';
import { type ToolDisplayContext } from '@/ai/types/ToolDisplayContext';
import { type ToolInput } from '@/ai/types/ToolInput';
import { isGenericRecordToolName } from '@/ai/utils/tool-display/isGenericRecordToolName';

const GenericRecordToolInputSchema = z.object({
  objectName: z.string().min(1),
});

// generic record tools name their object in the input, per-object tools in the tool index
export const getRecordToolOperation = ({
  toolName,
  toolInput,
  indexByName,
}: {
  toolName: string;
  toolInput: ToolInput;
  indexByName: ToolDisplayContext['indexByName'];
}): RecordToolOperation | undefined => {
  if (isGenericRecordToolName(toolName)) {
    const parsedInput = GenericRecordToolInputSchema.safeParse(toolInput);

    return parsedInput.success
      ? {
          operation: GENERIC_RECORD_TOOL_OPERATION_BY_NAME[toolName],
          objectName: parsedInput.data.objectName,
        }
      : undefined;
  }

  const indexEntry = indexByName.get(toolName);

  return isDefined(indexEntry?.operation) && isDefined(indexEntry.objectName)
    ? { operation: indexEntry.operation, objectName: indexEntry.objectName }
    : undefined;
};
