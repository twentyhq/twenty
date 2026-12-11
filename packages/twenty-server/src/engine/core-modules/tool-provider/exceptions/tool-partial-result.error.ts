import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

// Lets a batch tool stop at a failed item and still return what it already applied
export class ToolPartialResultError extends Error {
  constructor(
    readonly partialOutput: Required<Pick<ToolOutput, 'message' | 'result'>>,
    readonly failure: unknown,
  ) {
    super(partialOutput.message);
  }
}
