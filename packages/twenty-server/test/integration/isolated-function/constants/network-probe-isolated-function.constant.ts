import { join } from 'path';

import { type IsolatedFunction } from 'src/engine/core-modules/isolated-function/types/isolated-function.type';

export const NETWORK_PROBE_ISOLATED_FUNCTION: IsolatedFunction = {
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
