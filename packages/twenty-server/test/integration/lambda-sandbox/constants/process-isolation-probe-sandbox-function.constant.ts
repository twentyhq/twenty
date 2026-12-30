import { join } from 'path';

import { type LambdaSandboxFunction } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-function.type';

export const PROCESS_ISOLATION_PROBE_SANDBOX_FUNCTION: LambdaSandboxFunction = {
  name: 'twenty-integration-test-process-isolation-probe',
  handlerPathWithoutExtension: join(
    __dirname,
    '..',
    'fixtures',
    'process-isolation-probe.handler',
  ),
  externalPackages: [],
  memoryMb: 128,
  timeoutSeconds: 10,
};
