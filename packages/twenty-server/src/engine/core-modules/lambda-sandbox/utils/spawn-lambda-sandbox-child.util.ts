import { type ChildProcess, fork } from 'child_process';
import { dirname } from 'path';

import { buildLambdaSandboxChildEnv } from 'src/engine/core-modules/lambda-sandbox/utils/build-lambda-sandbox-child-env.util';
import { buildLambdaSandboxChildNodeFlags } from 'src/engine/core-modules/lambda-sandbox/utils/build-lambda-sandbox-child-node-flags.util';

export const spawnLambdaSandboxChild = ({
  entryPath,
  writableDirectory,
  egressProxyUrl,
  maxOldSpaceSizeMb,
}: {
  entryPath: string;
  writableDirectory: string;
  egressProxyUrl?: string;
  maxOldSpaceSizeMb?: number;
}): ChildProcess =>
  fork(entryPath, [], {
    cwd: writableDirectory,
    env: buildLambdaSandboxChildEnv({ writableDirectory, egressProxyUrl }),
    execArgv: buildLambdaSandboxChildNodeFlags({
      readableDirectory: dirname(entryPath),
      writableDirectory,
      allowNetwork: egressProxyUrl !== undefined,
      maxOldSpaceSizeMb,
    }),
    stdio: ['ignore', 'ignore', 'pipe', 'ipc'],
  });
