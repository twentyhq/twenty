import { isDefined } from 'twenty-shared/utils';

import { openOfficeDocumentOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/open-office-document-or-throw.util';
import { readOrderedOfficePartsOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/read-ordered-office-parts-or-throw.util';
import { readXlsxSharedStringsOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/read-xlsx-shared-strings-or-throw.util';
import { readXlsxSheetRowsOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/read-xlsx-sheet-rows-or-throw.util';

export const extractXlsxTextOrThrow = async (
  buffer: Buffer,
): Promise<string> => {
  const entries = await openOfficeDocumentOrThrow(buffer);
  const sharedStringsEntry = entries.get('xl/sharedStrings.xml');
  const sharedStrings = isDefined(sharedStringsEntry)
    ? await readXlsxSharedStringsOrThrow(sharedStringsEntry)
    : [];
  const sheets = await readOrderedOfficePartsOrThrow({
    entries,
    mainPartPath: 'xl/workbook.xml',
    partElementName: 'sheet',
  });

  const sheetTexts: string[] = [];

  for (const sheet of sheets) {
    const sheetRows = await readXlsxSheetRowsOrThrow({
      entry: sheet.entry,
      sharedStrings,
    });

    sheetTexts.push(`Sheet: ${sheet.name ?? ''}\n${sheetRows}`);
  }

  return sheetTexts.join('\n\n');
};
