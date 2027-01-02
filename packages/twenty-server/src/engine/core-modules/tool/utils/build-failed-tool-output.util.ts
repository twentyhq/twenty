import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export const buildFailedToolOutput = ({
  failureMessage,
  error,
}: {
  failureMessage: string;
  error: unknown;
}): ToolOutput => {
  const reason = error instanceof Error ? error.message : String(error);

  return {
    success: false,
    message: `${failureMessage}: ${reason}`,
    error: reason,
  };
};
