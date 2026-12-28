import { type ToolSet } from 'ai';
import {
  type GenericRecordToolName,
  PROPOSE_TOOL_CALL_TOOL_NAME,
} from 'twenty-shared/ai';

import { GENERIC_RECORD_TOOL_FACTORIES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-factories.constant';
import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolOutputTransformOptions } from 'src/engine/core-modules/tool-provider/types/tool-output-transform-options.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

const CHAT_RECORD_GUIDANCE: Partial<Record<GenericRecordToolName, string>> = {
  find_records:
    'Select relationship fields when pairing records. Use the workspace schema for indirect links.',
  create_records:
    'Verify required assignments and links in savedLinks or a narrow read. Indirect links require separate records.',
  delete_records: `Review affected links, then request approval with ${PROPOSE_TOOL_CALL_TOOL_NAME}, even for a soft deletion.`,
  destroy_records: `Review affected links and request approval with ${PROPOSE_TOOL_CALL_TOOL_NAME}.`,
  merge_records: `Request approval with ${PROPOSE_TOOL_CALL_TOOL_NAME} before committing the merge.`,
};

export const createGenericRecordTools = ({
  toolRegistry,
  context,
  outputOptions,
}: {
  toolRegistry: Pick<ToolRegistryService, 'resolveAndExecuteDatabaseCrud'>;
  context: ToolContext;
  outputOptions?: ToolOutputTransformOptions;
}): ToolSet =>
  Object.fromEntries(
    GENERIC_RECORD_TOOL_FACTORIES.map(
      ({ name, description, inputSchema, parseCall }) => [
        name,
        {
          description:
            context.requiresRecordApproval && CHAT_RECORD_GUIDANCE[name]
              ? `${description} ${CHAT_RECORD_GUIDANCE[name]}`
              : description,
          inputSchema,
          execute: async (parameters: unknown): Promise<ToolOutput> => {
            const call = await parseCall(parameters);

            if (!call.isValid) {
              return call.output;
            }

            return toolRegistry.resolveAndExecuteDatabaseCrud({
              objectName: call.objectName,
              operation: call.operation,
              args: call.args,
              context,
              outputOptions,
            });
          },
        },
      ],
    ),
  );
