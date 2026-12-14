import { isDefined } from 'twenty-shared/utils';

import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/tool/file-text-extraction/exceptions/file-text-extraction.exception';
import { openOfficeDocumentOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/open-office-document-or-throw.util';
import { readOfficeEntryParagraphs } from 'src/engine/core-modules/tool/file-text-extraction/utils/read-office-entry-paragraphs.util';

export const extractDocxTextOrThrow = async (
  buffer: Buffer,
): Promise<string> => {
  const entries = await openOfficeDocumentOrThrow(buffer);
  const body = entries.get('word/document.xml');

  if (!isDefined(body)) {
    throw new FileTextExtractionException({
      message: 'The document has no word/document.xml',
      code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
    });
  }

  return readOfficeEntryParagraphs(body);
};
