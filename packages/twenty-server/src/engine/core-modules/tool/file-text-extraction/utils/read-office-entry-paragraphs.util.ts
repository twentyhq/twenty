import { type File as ZipEntry } from 'unzipper';

import { getXmlLocalName } from 'src/engine/core-modules/tool/file-text-extraction/utils/get-xml-local-name.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/parse-office-document-entry-or-throw.util';

export const readOfficeEntryParagraphs = async (
  entry: ZipEntry,
): Promise<string> => {
  let text = '';
  let isInTextRun = false;

  await parseOfficeDocumentEntryOrThrow({
    entry,
    onOpenTag: (tag) => {
      switch (getXmlLocalName(tag.name)) {
        case 't':
          isInTextRun = true;
          break;
        case 'br':
          text += '\n';
          break;
      }
    },
    onCloseTag: (tag) => {
      switch (getXmlLocalName(tag.name)) {
        case 't':
          isInTextRun = false;
          break;
        case 'p':
          text += '\n';
          break;
      }
    },
    onText: (value) => {
      if (isInTextRun) {
        text += value;
      }
    },
  });

  return text.replace(/\n{3,}/g, '\n\n').trim();
};
