import { isDefined } from 'twenty-shared/utils';

import { fileObjectUrlByFile } from '@/chat/utils/fileObjectUrlByFile';

export const getFileObjectUrl = (file: File) => {
  const cachedObjectUrl = fileObjectUrlByFile.get(file);

  if (isDefined(cachedObjectUrl)) {
    return cachedObjectUrl;
  }

  const objectUrl = URL.createObjectURL(file);

  fileObjectUrlByFile.set(file, objectUrl);

  return objectUrl;
};
