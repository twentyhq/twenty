import { resolve, sep } from 'path';

import * as tar from 'tar';

import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';

export const MAX_EXTRACTED_SIZE_BYTES = 500 * 1024 * 1024;

export const extractTarballSecurely = async ({
  tarballPath,
  targetDir,
}: {
  tarballPath: string;
  targetDir: string;
}): Promise<void> => {
  let totalExtractedSize = 0;
  const absoluteTargetDir = resolve(targetDir);
  const resolvedTarget = absoluteTargetDir + sep;

  await tar.extract({
    file: tarballPath,
    cwd: absoluteTargetDir,
    filter: (entryPath, entry) => {
      const resolvedEntry = resolve(absoluteTargetDir, entryPath);

      if (!resolvedEntry.startsWith(resolvedTarget)) {
        return false;
      }

      if (entry.type === 'SymbolicLink' || entry.type === 'Link') {
        return false;
      }

      totalExtractedSize += entry.size ?? 0;

      if (totalExtractedSize > MAX_EXTRACTED_SIZE_BYTES) {
        throw new ApplicationException(
          `Extracted size exceeds ${MAX_EXTRACTED_SIZE_BYTES} bytes`,
          ApplicationExceptionCode.TARBALL_EXTRACTION_FAILED,
        );
      }

      return true;
    },
  });
};
