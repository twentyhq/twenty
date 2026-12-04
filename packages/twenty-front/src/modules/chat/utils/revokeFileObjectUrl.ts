import { isDefined } from 'twenty-shared/utils';

import { fileObjectUrlByFile } from '@/chat/utils/fileObjectUrlByFile';

export const revokeFileObjectUrl = (file: File) => {
  const objectUrl = fileObjectUrlByFile.get(file);

  if (!isDefined(objectUrl)) {
    return;
  }

  URL.revokeObjectURL(objectUrl);
  fileObjectUrlByFile.delete(file);
};
