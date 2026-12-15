const formatFileCount = (count: number) =>
  `${count} ${count === 1 ? 'file' : 'files'}`;

export const formatUploadSelection = ({
  uploadFileCount,
  unchangedFileCount,
}: {
  uploadFileCount: number;
  unchangedFileCount: number;
}) => {
  if (unchangedFileCount === 0) {
    return `Uploading ${formatFileCount(uploadFileCount)}…`;
  }

  if (uploadFileCount === 0) {
    return `Skipping ${formatFileCount(unchangedFileCount)} already uploaded.`;
  }

  return `Uploading ${formatFileCount(uploadFileCount)}, skipping ${formatFileCount(unchangedFileCount)} already uploaded…`;
};
