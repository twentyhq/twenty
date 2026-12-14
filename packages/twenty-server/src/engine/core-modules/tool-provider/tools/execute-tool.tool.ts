import { isNonEmptyString } from '@sniptt/guards';
import { jsonSchema } from 'ai';
import { type JSONSchema7 } from 'json-schema';
import { EXECUTE_TOOL_TOOL_NAME } from 'twenty-shared/ai';
import { isDefined, isPlainObject } from 'twenty-shared/utils';
import { z } from 'zod';

import { type ToolRegistryService } from 'src/engine/core-modules/tool-provider/services/tool-registry.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type ToolOutputTransformOptions } from 'src/engine/core-modules/tool-provider/types/tool-output-transform-options.type';
import { buildToolNotCallableOutput } from 'src/engine/core-modules/tool-provider/utils/build-tool-not-callable-output.util';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { resolveToolNameAlias } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-name-alias.util';

const executeToolInputZodSchema = z.object({
  toolName: z.string().describe('Tool name, as confirmed by learn_tools.'),
  arguments: z
    .record(z.string(), z.unknown())
    .describe('Arguments matching the schema returned by learn_tools.'),
});

export type ExecuteToolInput = z.infer<typeof executeToolInputZodSchema>;

const acceptedExecuteToolInputZodSchema = executeToolInputZodSchema.partial({
  toolName: true,
});

type AcceptedExecuteToolInput = z.infer<
  typeof acceptedExecuteToolInputZodSchema
>;

const nestedExecuteToolInputZodSchema = z.object({
  arguments: executeToolInputZodSchema,
});

const hasToolName = (parameters: unknown): parameters is ExecuteToolInput =>
  isPlainObject(parameters) && isNonEmptyString(parameters.toolName);

export const unwrapNestedExecuteToolInput = (
  parameters: unknown,
): Partial<ExecuteToolInput> => {
  if (hasToolName(parameters)) {
    return parameters;
  }

  const nestedInput = nestedExecuteToolInputZodSchema.safeParse(parameters);

  return nestedInput.success ? nestedInput.data.arguments : {};
};

const executeToolInputSchema = jsonSchema<AcceptedExecuteToolInput>(
  () => {
    const schema = z.toJSONSchema(executeToolInputZodSchema, {
      target: 'draft-7',
      io: 'input',
    }) as JSONSchema7;

    schema.additionalProperties = false;

    return schema;
  },
  {
    validate: async (value) => {
      const result = await z.safeParseAsync(
        acceptedExecuteToolInputZodSchema,
        value,
      );

      return result.success
        ? { success: true, value: result.data }
        : { success: false, error: result.error };
    },
  },
);

// All invocations route through the registry — there is no fast path for
// preloaded or native tools. Native tools are exposed to the model directly
// via the top-level ToolSet passed to streamText, not through this meta-tool.
export const createExecuteToolTool = (
  toolRegistry: Pick<ToolRegistryService, 'resolveAndExecute'>,
  context: ToolContext,
  options?: ToolOutputTransformOptions & {
    isToolAllowed?: (toolName: string) => boolean;
  },
) => ({
  description:
    'Execute a tool by name with arguments. Call learn_tools first to discover the required input schema.',
  inputSchema: executeToolInputSchema,
  execute: async (
    parameters: AcceptedExecuteToolInput | undefined,
  ): Promise<ToolOutput> => {
    const { toolName: requestedToolName, arguments: toolArguments = {} } =
      unwrapNestedExecuteToolInput(parameters);

    if (!isNonEmptyString(requestedToolName)) {
      return {
        success: false,
        message: 'Tool name is required',
        error: `toolName is missing. Call ${EXECUTE_TOOL_TOOL_NAME} again as { "toolName": "<tool name confirmed by learn_tools>", "arguments": { ... } }, keeping the same arguments.`,
      };
    }

    const toolName = resolveToolNameAlias(requestedToolName);
    const isToolAllowed = options?.isToolAllowed?.(toolName);

    if (isDefined(isToolAllowed) && !isToolAllowed) {
      return buildToolNotCallableOutput(toolName);
    }

    return toolRegistry.resolveAndExecute(
      requestedToolName,
      toolArguments,
      context,
      {
        compactOutput: options?.compactOutput,
        spillLargeOutput: options?.spillLargeOutput,
      },
    );
  },
});
