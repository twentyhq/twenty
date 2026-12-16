import { GENERIC_RECORD_TOOL_FACTORIES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-factories.constant';
import { type GenericRecordToolCall } from 'src/engine/core-modules/tool-provider/types/generic-record-tool-call.type';

// Lets a proposal be shown and approved as the per-object operation it runs
export const parseGenericRecordToolCall = async ({
  toolName,
  parameters,
}: {
  toolName: string;
  parameters: unknown;
}): Promise<GenericRecordToolCall | undefined> =>
  GENERIC_RECORD_TOOL_FACTORIES.find(
    ({ name }) => name === toolName,
  )?.parseCall(parameters);
