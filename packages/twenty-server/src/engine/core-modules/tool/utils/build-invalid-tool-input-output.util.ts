import { type ZodError } from 'zod';

import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const buildInvalidToolInputOutput = ({
  toolLabel,
  error,
}: {
  toolLabel: string;
  error: ZodError;
}): ToolOutput => ({
  success: false,
  message: `Invalid input for ${toolLabel}`,
  error: error.issues
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('; '),
});
