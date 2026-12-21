import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { type LambdaSandboxRunOutcome } from 'src/engine/core-modules/lambda-sandbox/types/lambda-sandbox-run-outcome.type';
import { spawnLambdaSandboxChild } from 'src/engine/core-modules/lambda-sandbox/utils/spawn-lambda-sandbox-child.util';
import { waitForLambdaSandboxChildOutcome } from 'src/engine/core-modules/lambda-sandbox/utils/wait-for-lambda-sandbox-child-outcome.util';

export const runLambdaSandboxChild = async ({
  entryPath,
  payload,
  egressProxyUrl,
  timeoutMs,
  maxOldSpaceSizeMb,
}: {
  entryPath: string;
  payload: unknown;
  egressProxyUrl?: string;
  timeoutMs: number;
  maxOldSpaceSizeMb?: number;
}): Promise<LambdaSandboxRunOutcome> => {
  // The permission model checks resolved paths, and the temporary directory is a symlink on macOS
  const writableDirectory = await fs.mkdtemp(
    join(await fs.realpath(tmpdir()), 'lambda-sandbox-'),
  );

  try {
    const child = spawnLambdaSandboxChild({
      entryPath: await fs.realpath(entryPath),
      writableDirectory,
      egressProxyUrl,
      maxOldSpaceSizeMb,
    });

    return await waitForLambdaSandboxChildOutcome({
      child,
      payload,
      timeoutMs,
    });
  } finally {
    await fs.rm(writableDirectory, { recursive: true, force: true });
  }
};
