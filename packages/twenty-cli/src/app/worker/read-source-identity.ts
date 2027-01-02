import { stop } from 'esbuild';

import { createFailedToolingResult } from '@/app/create-failed-tooling-result';
import { readApplicationIdentity } from '@/app/source/read-application-identity';
import { type AppSourceIdentity } from '@/app/source/types/app-source-identity.type';
import { type ToolingResult } from '@/app/types/tooling-result.type';

export const readSourceIdentity = async ({
  appPath,
  signal,
}: {
  appPath: string;
  signal: AbortSignal;
}): Promise<ToolingResult<AppSourceIdentity>> => {
  try {
    return {
      success: true,
      data: await readApplicationIdentity({ appPath, signal }),
      diagnostics: [],
    };
  } catch (error) {
    return createFailedToolingResult({
      error,
      fallbackCode: 'IDENTITY_READ_FAILED',
      isCancelled: signal.aborted,
    });
  } finally {
    await stop();
  }
};
