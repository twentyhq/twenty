import {
  LambdaSandboxException,
  LambdaSandboxExceptionCode,
} from 'src/engine/core-modules/lambda-sandbox/exceptions/lambda-sandbox.exception';
import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';

export const getLambdaSandboxResultOrThrow = ({
  sandboxFunctionName,
  outcome,
}: {
  sandboxFunctionName: string;
  outcome: LambdaSandboxRunOutcome;
}): unknown => {
  switch (outcome.type) {
    case 'succeeded':
      return outcome.result;
    case 'timedOut':
      throw new LambdaSandboxException(
        `${sandboxFunctionName} timed out`,
        LambdaSandboxExceptionCode.TIMED_OUT,
      );
    case 'failed':
      throw new LambdaSandboxException(
        `${sandboxFunctionName} failed: ${outcome.reason}`,
        LambdaSandboxExceptionCode.INVOKE_FAILED,
      );
  }
};
