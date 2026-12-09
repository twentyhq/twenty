import { Crc64Nvme } from '@aws-sdk/crc64-nvme';

import { readBlobChunks } from '@/utils/read-blob-chunks';

export const computeCrc64Nvme = async (bytes: Blob) => {
  const checksum = new Crc64Nvme();

  for await (const chunk of readBlobChunks(bytes)) {
    checksum.update(chunk);
  }

  return Buffer.from(await checksum.digest()).toString('base64');
};
