import { promises as fs } from 'fs';
import { join } from 'path';

import { replaceCoreClient } from 'twenty-client-sdk/generate';

import { createZipFile } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/create-zip-file';
import { TemporaryDirManager } from 'src/engine/core-modules/logic-function/logic-function-drivers/utils/temporary-dir-manager';
import { SDK_CLIENT_PACKAGE_DIRNAME } from 'src/engine/core-modules/sdk-client/constants/sdk-client-package-dirname';
import { type SdkClientArchiveContent } from 'src/engine/core-modules/sdk-client/types/sdk-client-archive-content.type';
import { copySdkClientPackageContent } from 'src/engine/core-modules/sdk-client/utils/copy-sdk-client-package-content.util';

export const buildSdkClientArchiveInProcess = async ({
  schema,
  content,
}: {
  schema: string;
  content: SdkClientArchiveContent;
}): Promise<Buffer> => {
  const temporaryDirManager = new TemporaryDirManager();

  try {
    const { sourceTemporaryDir } = await temporaryDirManager.init();
    const packageRoot = join(sourceTemporaryDir, 'twenty-client-sdk');
    const archivePath = join(sourceTemporaryDir, 'twenty-client-sdk.zip');

    await copySdkClientPackageContent({
      packageRoot: SDK_CLIENT_PACKAGE_DIRNAME,
      destination: packageRoot,
      content,
    });
    await replaceCoreClient({ packageRoot, schema, content });
    await createZipFile(packageRoot, archivePath);

    return await fs.readFile(archivePath);
  } finally {
    await temporaryDirManager.clean();
  }
};
