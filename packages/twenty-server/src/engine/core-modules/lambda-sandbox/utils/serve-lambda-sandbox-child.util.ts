import { writeSync } from 'fs';

import { LAMBDA_SANDBOX_CHILD_RESULT_FILE_DESCRIPTOR } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-child-result-file-descriptor.constant';
import { LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH } from 'src/engine/core-modules/lambda-sandbox/constants/lambda-sandbox-max-diagnostic-length.constant';
import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';

// The permission model does not cover signals, so the child could otherwise kill its parent or open its debugger
const removeControlOverOtherProcesses = () => {
  for (const processControl of [
    'kill',
    '_kill',
    '_debugProcess',
    '_debugEnd',
  ]) {
    Reflect.deleteProperty(process, processControl);
  }

  Reflect.deleteProperty(process.getBuiltinModule('node:os'), 'setPriority');
};

const readStandardInput = async (): Promise<string> => {
  const chunks: Buffer[] = [];

  for await (const chunk of process.stdin) {
    chunks.push(chunk);
  }

  return Buffer.concat(chunks).toString();
};

export const serveLambdaSandboxChild = async <TPayload, TResult>(
  handler: (payload: TPayload) => Promise<TResult>,
): Promise<void> => {
  removeControlOverOtherProcesses();

  const payload: TPayload = JSON.parse(await readStandardInput());

  const outcome = await handler(payload).then(
    (result): LambdaSandboxRunOutcome => ({ type: 'succeeded', result }),
    (error: unknown): LambdaSandboxRunOutcome => ({
      type: 'failed',
      reason: (error instanceof Error ? error.message : String(error)).slice(
        0,
        LAMBDA_SANDBOX_MAX_DIAGNOSTIC_LENGTH,
      ),
    }),
  );

  writeSync(
    LAMBDA_SANDBOX_CHILD_RESULT_FILE_DESCRIPTOR,
    JSON.stringify(outcome),
  );
  process.exit(0);
};
