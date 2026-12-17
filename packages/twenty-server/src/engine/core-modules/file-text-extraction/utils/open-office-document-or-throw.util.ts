import { Open, type File as ZipEntry } from 'unzipper';

import { OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES } from 'src/engine/core-modules/file-text-extraction/constants/office-document-max-uncompressed-size-bytes.constant';
import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';

export const openOfficeDocumentOrThrow = async (
  content: Buffer,
): Promise<Map<string, ZipEntry>> => {
  const directory = await Open.buffer(content);

  const uncompressedSize = directory.files.reduce(
    (totalSize, entry) => totalSize + entry.uncompressedSize,
    0,
  );

  if (uncompressedSize > OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES) {
    throw new FileTextExtractionError(
      `The document unpacks to ${uncompressedSize} bytes, above the limit of ${OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES} bytes`,
      'FILE_TOO_LARGE',
    );
  }

  return new Map(directory.files.map((entry) => [entry.path, entry]));
};
