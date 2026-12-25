import { FileFolder } from 'twenty-shared/types';

import {
  FileStorageException,
  FileStorageExceptionCode,
} from 'src/engine/core-modules/file-storage/interfaces/file-storage-exception';
import { extractFileFolderFromFileEntityPath } from 'src/engine/core-modules/file/utils/extract-file-folder-from-file-entity-path.util';

describe('extractFileFolderFromFileEntityPath', () => {
  it('returns the file folder a path starts with', () => {
    expect(
      extractFileFolderFromFileEntityPath(
        `${FileFolder.FilesField}/subfolder/file.txt`,
      ),
    ).toBe(FileFolder.FilesField);
  });

  it('throws for a path outside every file folder', () => {
    expect(() =>
      extractFileFolderFromFileEntityPath('invalid-folder/file.txt'),
    ).toThrow(
      new FileStorageException(
        'File folder invalid-folder is not allowed',
        FileStorageExceptionCode.INVALID_FILE_PATH,
      ),
    );
  });

  it('throws when the folder name only prefixes the first segment', () => {
    expect(() =>
      extractFileFolderFromFileEntityPath(`${FileFolder.FilesField}-old/a.txt`),
    ).toThrow(FileStorageException);
  });
});
