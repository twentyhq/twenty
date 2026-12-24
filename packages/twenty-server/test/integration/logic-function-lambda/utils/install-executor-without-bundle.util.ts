import {
  type Lambda,
  waitUntilFunctionUpdatedV2,
} from '@aws-sdk/client-lambda';
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { copyExecutor } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/copy-executor';
import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';

export const installExecutorWithoutBundle = async ({
  lambdaClient,
  functionName,
}: {
  lambdaClient: Lambda;
  functionName: string;
}): Promise<void> => {
  const buildDirectory = await fs.mkdtemp(join(tmpdir(), 'bare-executor-'));
  const sourceDirectory = join(buildDirectory, 'source');
  const zipPath = join(buildDirectory, 'executor.zip');

  try {
    await fs.mkdir(sourceDirectory);
    await copyExecutor(sourceDirectory);
    await createZipFile(sourceDirectory, zipPath);

    await lambdaClient.updateFunctionCode({
      FunctionName: functionName,
      ZipFile: await fs.readFile(zipPath),
    });
    await waitUntilFunctionUpdatedV2(
      { client: lambdaClient, maxWaitTime: 60 },
      { FunctionName: functionName },
    );
  } finally {
    await fs.rm(buildDirectory, { recursive: true, force: true });
  }
};
