import { isPlainObject } from 'twenty-shared/utils';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';
import { buildInvalidToolArgumentsOutput } from 'src/engine/core-modules/tool/utils/build-invalid-tool-arguments-output.util';

// JSON-schema tools are not validated at dispatch, so a closed schema would otherwise drop misplaced keys
export const buildUnknownToolArgumentsOutput = ({
  toolName,
  inputSchema,
  args,
}: {
  toolName: string;
  inputSchema: unknown;
  args: Record<string, unknown> | undefined;
}): ToolOutput | undefined => {
  if (
    !isPlainObject(inputSchema) ||
    inputSchema.additionalProperties !== false ||
    !isPlainObject(inputSchema.properties)
  ) {
    return undefined;
  }

  const knownArgumentNames = Object.keys(inputSchema.properties);
  const unknownArgumentNames = Object.keys(args ?? {}).filter(
    (argumentName) => !knownArgumentNames.includes(argumentName),
  );

  if (unknownArgumentNames.length === 0) {
    return undefined;
  }

  return buildInvalidToolArgumentsOutput({
    toolName,
    error: new Error(
      `unknown argument(s) ${unknownArgumentNames.join(', ')}. Accepted arguments: ${knownArgumentNames.join(', ')}.`,
    ),
  });
};
