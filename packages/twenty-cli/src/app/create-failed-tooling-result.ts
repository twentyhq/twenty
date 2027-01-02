import { type ToolingDiagnostic } from '@/app/types/tooling-result.type';
import { CliError } from '@/output/cli-error';

export const createFailedToolingResult = ({
  error,
  fallbackCode,
  isCancelled = false,
  diagnostics = [],
}: {
  error: unknown;
  fallbackCode: string;
  isCancelled?: boolean;
  diagnostics?: ToolingDiagnostic[];
}) => ({
  success: false as const,
  error: {
    code: isCancelled
      ? 'CANCELLED'
      : error instanceof CliError
        ? error.code
        : fallbackCode,
    message: error instanceof Error ? error.message : String(error),
    ...(error instanceof CliError
      ? { hint: error.hint, details: error.details }
      : {}),
  },
  diagnostics,
});
