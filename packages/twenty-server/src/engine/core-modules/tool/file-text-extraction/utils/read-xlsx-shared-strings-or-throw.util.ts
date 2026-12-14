import { type File as ZipEntry } from 'unzipper';

import { getXmlLocalName } from 'src/engine/core-modules/tool/file-text-extraction/utils/get-xml-local-name.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/parse-office-document-entry-or-throw.util';

// Phonetic runs (rPh) hold furigana readings, not cell text
export const readXlsxSharedStringsOrThrow = async (
  entry: ZipEntry,
): Promise<string[]> => {
  const sharedStrings: string[] = [];
  let currentString = '';
  let isInText = false;
  let isInPhoneticRun = false;

  await parseOfficeDocumentEntryOrThrow({
    entry,
    onOpenTag: ({ name }) => {
      switch (getXmlLocalName(name)) {
        case 'si':
          currentString = '';
          break;
        case 't':
          isInText = true;
          break;
        case 'rPh':
          isInPhoneticRun = true;
          break;
      }
    },
    onCloseTag: ({ name }) => {
      switch (getXmlLocalName(name)) {
        case 'si':
          sharedStrings.push(currentString);
          break;
        case 't':
          isInText = false;
          break;
        case 'rPh':
          isInPhoneticRun = false;
          break;
      }
    },
    onText: (text) => {
      if (isInText && !isInPhoneticRun) {
        currentString += text;
      }
    },
  });

  return sharedStrings;
};
