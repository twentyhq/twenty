import { isDefined } from 'twenty-shared/utils';

import { type SeededToolStep } from 'src/engine/workspace-manager/dev-seeder/data/utils/seeded-tool-step.type';

export const buildExecuteToolSeedStep = ({
  toolName,
  toolArguments,
  message,
  result,
  errorText,
  reasoning,
}: {
  toolName: string;
  toolArguments: Record<string, unknown>;
  message?: string;
  result?: Record<string, unknown>;
  errorText?: string;
  reasoning?: string;
}): SeededToolStep => ({
  toolName: 'execute_tool',
  input: { toolName, arguments: toolArguments },
  output: isDefined(errorText)
    ? undefined
    : {
        success: true,
        message,
        result,
      },
  errorText,
  reasoning,
});
