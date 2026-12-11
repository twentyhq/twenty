import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

export class ToolPartialResultError extends Error {
  readonly partialOutput: Required<Pick<ToolOutput, 'message' | 'result'>>;
  readonly failure: unknown;

  constructor({
    partialOutput,
    failure,
  }: {
    partialOutput: Required<Pick<ToolOutput, 'message' | 'result'>>;
    failure: unknown;
  }) {
    super(partialOutput.message);
    this.partialOutput = partialOutput;
    this.failure = failure;
  }
}
