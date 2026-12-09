export const findDuplicatedFileId = (
  files: { fileId: string }[],
): string | undefined =>
  files.find(
    (file, index) =>
      files.findIndex(({ fileId }) => fileId === file.fileId) !== index,
  )?.fileId;
