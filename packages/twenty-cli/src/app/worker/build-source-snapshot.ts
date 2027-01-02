import { stop } from 'esbuild';

import { createFailedToolingResult } from '@/app/create-failed-tooling-result';
import { resolveSourceSdk } from '@/app/project/resolve-source-sdk';
import { buildSnapshot, releaseSnapshot } from '@/app/snapshots/build-snapshot';
import {
  type ToolingBuild,
  type ToolingResult,
} from '@/app/types/tooling-result.type';

export const buildSourceSnapshot = async ({
  appPath,
  signal,
}: {
  appPath: string;
  signal: AbortSignal;
}): Promise<ToolingResult<ToolingBuild>> => {
  try {
    signal.throwIfAborted();
    await resolveSourceSdk({ appPath });

    return await buildSnapshot({ appPath, signal });
  } catch (error) {
    return createFailedToolingResult({
      error,
      fallbackCode: 'BUILD_FAILED',
      isCancelled: signal.aborted,
    });
  } finally {
    await stop();
  }
};

export const releaseSourceSnapshot = releaseSnapshot;
