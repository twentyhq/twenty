import { isDefined } from 'twenty-shared/utils';

import {
  ReadFileToolException,
  ReadFileToolExceptionCode,
} from 'src/engine/core-modules/tool/tools/read-file-tool/exceptions/read-file-tool.exception';
import { openOfficeDocumentOrThrow } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/open-office-document-or-throw.util';
import { readOfficeEntryParagraphs } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/read-office-entry-paragraphs.util';

export const extractDocxTextOrThrow = async (
  buffer: Buffer,
): Promise<string> => {
  const entries = await openOfficeDocumentOrThrow(buffer);
  const body = entries.get('word/document.xml');

  if (!isDefined(body)) {
    throw new ReadFileToolException(
      'The document has no word/document.xml',
      ReadFileToolExceptionCode.FILE_CONTENT_UNREADABLE,
    );
  }

  return readOfficeEntryParagraphs(body);
};
