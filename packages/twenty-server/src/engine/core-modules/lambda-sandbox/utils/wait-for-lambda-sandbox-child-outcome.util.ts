import { type ChildProcess } from 'child_process';

import { LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-diagnostic-length.constant';
import { lambdaSandboxRunOutcomeSchema } from 'src/engine/core-modules/lambda-sandbox/schemas/lambda-sandbox-run-outcome.schema';
import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';

export const waitForLambdaSandboxChildOutcome = ({
  child,
  payload,
  timeoutMs,
}: {
  child: ChildProcess;
  payload: unknown;
  timeoutMs: number;
}): Promise<LambdaSandboxRunOutcome> =>
  new Promise((resolve) => {
    let outcome: LambdaSandboxRunOutcome | undefined;
    let stderrTail = '';

    const stopChild = (stoppedOutcome: LambdaSandboxRunOutcome) => {
      outcome ??= stoppedOutcome;
      child.kill('SIGKILL');
    };

    const timeout = setTimeout(
      () => stopChild({ type: 'timedOut' }),
      Math.max(timeoutMs, 0),
    );

    child.stderr?.on('data', (chunk: Buffer) => {
      stderrTail = (stderrTail + chunk.toString()).slice(
        -LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH,
      );
    });
    child.once('message', (message) => {
      const parsedOutcome = lambdaSandboxRunOutcomeSchema.safeParse(message);

      outcome ??= parsedOutcome.success
        ? parsedOutcome.data
        : {
            type: 'failed',
            reason: 'The child process sent an invalid result',
          };
    });
    child.once('error', (error) =>
      stopChild({ type: 'failed', reason: error.message }),
    );
    child.once('close', () => {
      clearTimeout(timeout);
      resolve(
        outcome ?? {
          type: 'failed',
          reason: stderrTail || 'The child process exited without a result',
        },
      );
    });

    child.send({ payload });
  });
