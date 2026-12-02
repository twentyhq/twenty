import { type ToolSet } from 'ai';

import { GENERIC_RECORD_TOOL_FACTORIES } from 'src/engine/core-modules/tool-provider/constants/generic-record-tool-factories.constant';
import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolOutputTransformOptions } from 'src/engine/core-modules/tool-provider/types/tool-output-transform-options.type';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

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
          description,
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
