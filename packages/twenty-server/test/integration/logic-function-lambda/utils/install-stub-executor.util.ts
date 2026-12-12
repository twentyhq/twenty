import {
  type Lambda,
  waitUntilFunctionUpdatedV2,
} from '@aws-sdk/client-lambda';
import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';

export const installStubExecutor = async ({
  lambdaClient,
  functionName,
  result,
}: {
  lambdaClient: Lambda;
  functionName: string;
  result: object;
}): Promise<void> => {
  const buildDirectory = await fs.mkdtemp(join(tmpdir(), 'stub-executor-'));
  const sourceDirectory = join(buildDirectory, 'source');
  const zipPath = join(buildDirectory, 'executor.zip');

  try {
    await fs.mkdir(sourceDirectory);
    await fs.writeFile(
      join(sourceDirectory, 'index.mjs'),
      `export const handler = async () => (${JSON.stringify(result)});`,
    );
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
