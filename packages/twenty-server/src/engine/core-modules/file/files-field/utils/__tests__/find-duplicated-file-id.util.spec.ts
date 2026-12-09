import { findDuplicatedFileId } from 'src/engine/core-modules/file/files-field/utils/find-duplicated-file-id.util';

describe('findDuplicatedFileId', () => {
  it('should return undefined when every file is listed once', () => {
    expect(
      findDuplicatedFileId([
        { fileId: 'file-1', label: 'one.txt' },
        { fileId: 'file-2', label: 'two.txt' },
      ]),
    ).toBeUndefined();
  });

  it('should return the id of a file listed twice', () => {
    expect(
      findDuplicatedFileId([
        { fileId: 'file-1', label: 'one.txt' },
        { fileId: 'file-2', label: 'two.txt' },
        { fileId: 'file-1', label: 'other.txt' },
      ]),
    ).toBe('file-1');
  });

  it('should return undefined for an empty list', () => {
    expect(findDuplicatedFileId([])).toBeUndefined();
  });
});
