import { FileFolder } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';

export const extractFileFolderFromFileEntityPath = (
  path: string,
): FileFolder => {
  const [pathPrefix] = path.split('/');
  const fileFolder = Object.values(FileFolder).find(
    (fileFolder) => fileFolder === pathPrefix,
  );

  if (!isDefined(fileFolder)) {
    throw new FileStorageException(
      `File folder ${pathPrefix} is not allowed`,
      FileStorageExceptionCode.INVALID_FILE_PATH,
    );
  }

  return fileFolder;
};
