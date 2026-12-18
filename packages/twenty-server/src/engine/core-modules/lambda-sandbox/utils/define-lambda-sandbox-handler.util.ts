import { LAMBDA_SANDBOX_CHILD_ENVIRONMENT_VARIABLE } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-child-environment-variable.constant';
import { LAMBDA_SANDBOX_CHILD_SHUTDOWN_MARGIN_MS } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-child-shutdown-margin-ms.constant';
import { type LambdaSandboxInvocation } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-invocation.type';
import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';
import { runLambdaSandboxChild } from 'src/engine/core-modules/lambda-sandbox/utils/run-lambda-sandbox-child.util';
import { serveLambdaSandboxChild } from 'src/engine/core-modules/lambda-sandbox/utils/serve-lambda-sandbox-child.util';

export const defineLambdaSandboxHandler = <TPayload, TResult>(
  handler: (payload: TPayload) => Promise<TResult>,
) => {
  if (process.env[LAMBDA_SANDBOX_CHILD_ENVIRONMENT_VARIABLE] === 'true') {
    void serveLambdaSandboxChild(handler);
  }

  // A warm Lambda environment serves every invocation of a workspace, so each one runs in a fresh child process
  return (
    { payload, egressProxyUrl }: LambdaSandboxInvocation<TPayload>,
    context: { getRemainingTimeInMillis: () => number },
  ): Promise<LambdaSandboxRunOutcome> =>
    runLambdaSandboxChild({
      entryPath: __filename,
      payload,
      egressProxyUrl,
      timeoutMs:
        context.getRemainingTimeInMillis() -
        LAMBDA_SANDBOX_CHILD_SHUTDOWN_MARGIN_MS,
    });
};
