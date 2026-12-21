import { LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-diagnostic-length.constant';
import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';
import { removeControlOverOtherProcesses } from 'src/engine/core-modules/lambda-sandbox/utils/remove-control-over-other-processes.util';

export const serveLambdaSandboxChild = <TPayload, TResult>(
  handler: (payload: TPayload) => Promise<TResult>,
): void => {
  removeControlOverOtherProcesses();

  process.once('message', ({ payload }: { payload: TPayload }) => {
    void handler(payload)
      .then(
        (result): LambdaSandboxRunOutcome => ({ type: 'succeeded', result }),
        (error: unknown): LambdaSandboxRunOutcome => ({
          type: 'failed',
          reason: (error instanceof Error
            ? error.message
            : String(error)
          ).slice(0, LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH),
        }),
      )
      .then((outcome) =>
        process.send?.(outcome, undefined, undefined, () => process.exit(0)),
      );
  });
};
