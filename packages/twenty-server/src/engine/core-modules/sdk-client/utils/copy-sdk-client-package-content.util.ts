import { promises as fs } from 'fs';
import path from 'path';

import { type SdkClientArchiveContent } from 'src/engine/core-modules/sdk-client/types/sdk-client-archive-content.type';

const PACKAGE_MANIFEST_NAME = 'package.json';
const BUILD_DIRECTORY_NAME = 'dist';
const TYPESCRIPT_FILE_NAME_REGEX = /\.[cm]?ts$/;

export const copySdkClientPackageContent = async ({
  packageRoot,
  destination,
  content,
}: {
  packageRoot: string;
  destination: string;
  content: SdkClientArchiveContent;
}): Promise<void> => {
  const buildEntries = await fs.readdir(
    path.join(packageRoot, BUILD_DIRECTORY_NAME),
    {
      recursive: true,
      withFileTypes: true,
    },
  );

  const relativePaths = [
    PACKAGE_MANIFEST_NAME,
    ...buildEntries
      .filter(
        (entry) =>
          entry.isFile() &&
          TYPESCRIPT_FILE_NAME_REGEX.test(entry.name) === (content === 'types'),
      )
      .map((entry) =>
        path.relative(packageRoot, path.join(entry.parentPath, entry.name)),
      ),
  ];

  for (const relativePath of relativePaths) {
    const destinationPath = path.join(destination, relativePath);

    await fs.mkdir(path.dirname(destinationPath), { recursive: true });
    await fs.copyFile(path.join(packageRoot, relativePath), destinationPath);
  }
};
