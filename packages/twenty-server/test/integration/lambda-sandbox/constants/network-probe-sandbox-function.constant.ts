import { join } from 'path';

import { type LambdaSandboxFunction } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-function.type';

export const NETWORK_PROBE_SANDBOX_FUNCTION: LambdaSandboxFunction = {
  name: 'twenty-integration-test-network-probe',
  handlerPathWithoutExtension: join(
    __dirname,
    '..',
    'fixtures',
    'network-probe.handler',
  ),
  externalPackages: [],
  memoryMb: 128,
  timeoutSeconds: 10,
};
