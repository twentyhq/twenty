import { type File as ZipEntry } from 'unzipper';

import { OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES } from 'src/engine/core-modules/tool/file-text-extraction/constants/office-document-max-uncompressed-size-bytes.constant';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/tool/file-text-extraction/exceptions/file-text-extraction.exception';

export const openOfficeDocumentOrThrow = async (
  buffer: Buffer,
): Promise<Map<string, ZipEntry>> => {
  const { default: unzipper } = await import('unzipper');
  const directory = await unzipper.Open.buffer(buffer);

  const uncompressedSize = directory.files.reduce(
    (totalSize, entry) => totalSize + entry.uncompressedSize,
    0,
  );

  if (uncompressedSize > OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES) {
    throw new FileTextExtractionException({
      message: `The document unpacks to ${uncompressedSize} bytes, above the limit of ${OFFICE_DOCUMENT_MAX_UNCOMPRESSED_SIZE_BYTES} bytes`,
      code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
    });
  }

  return new Map(directory.files.map((entry) => [entry.path, entry]));
};
