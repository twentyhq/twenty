import { isNonEmptyString, isUndefined } from '@sniptt/guards';

import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { escapeCsvCell } from 'src/engine/core-modules/file-text-extraction/utils/escape-csv-cell.util';
import { FileTextPartWriter } from 'src/engine/core-modules/file-text-extraction/utils/file-text-part-writer';
import { openOfficeDocumentOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/open-office-document-or-throw.util';
import { readXlsxSharedStringsOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/read-xlsx-shared-strings-or-throw.util';
import { readXlsxSheetOverviewOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/read-xlsx-sheet-overview-or-throw.util';
import { readXlsxSheetRowsOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/read-xlsx-sheet-rows-or-throw.util';
import { readXlsxSheetsOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/read-xlsx-sheets-or-throw.util';

export const extractXlsxTextPartOrThrow = async ({
  content,
  offset,
  sheetName,
}: {
  content: Buffer;
  offset: number;
  sheetName?: string;
}): Promise<FileTextPart> => {
  const entries = await openOfficeDocumentOrThrow(content);
  const sharedStringsEntry = entries.get('xl/sharedStrings.xml');
  const sharedStrings = isUndefined(sharedStringsEntry)
    ? []
    : await readXlsxSharedStringsOrThrow(sharedStringsEntry);
  const sheets = await readXlsxSheetsOrThrow(entries);
  const firstSheetIndex = isUndefined(sheetName)
    ? 0
    : sheets.findIndex((sheet) => sheet.name === sheetName);

  if (firstSheetIndex === -1) {
    throw new FileTextExtractionError(
      `The workbook has no sheet named "${sheetName}". Its sheets are: ${sheets.map((sheet) => `"${sheet.name}"`).join(', ')}`,
      'SHEET_NOT_FOUND',
    );
  }

  const partWriter = new FileTextPartWriter('\n');
  const isFirstPart = isUndefined(sheetName) && offset === 0;

  if (isFirstPart && sheets.length > 0) {
    const sheetOverviews: string[] = [];

    for (const sheet of sheets) {
      sheetOverviews.push(
        await readXlsxSheetOverviewOrThrow({ sheet, sharedStrings }),
      );
    }

    const workbookOverview = `The workbook has ${sheets.length} sheets:\n${sheetOverviews.join('\n')}`;

    if (!partWriter.tryAppend(workbookOverview)) {
      partWriter.appendTruncated({
        block: workbookOverview,
        truncationNote: '\n[The rest of the sheet list is too long to read]',
      });

      return {
        text: partWriter.getText(),
        nextOffset: 0,
        nextSheetName: sheets[0].name,
      };
    }
  }

  let hasWrittenRow = false;

  for (
    let sheetIndex = firstSheetIndex;
    sheetIndex < sheets.length;
    sheetIndex++
  ) {
    const sheet = sheets[sheetIndex];
    const firstRowIndex = sheetIndex === firstSheetIndex ? offset : 0;
    const sheetTitle = `Sheet "${sheet.name}"${firstRowIndex > 0 ? ', continued' : ''}:`;
    let rowIndex = 0;
    let headerLine: string | undefined;
    let isSheetTitleWritten = false;
    let nextOffset: number | undefined;

    await readXlsxSheetRowsOrThrow({
      entry: sheet.entry,
      sharedStrings,
      shouldStop: () => !isUndefined(nextOffset),
      onRow: (cells) => {
        const currentRowIndex = rowIndex++;

        if (!cells.some(isNonEmptyString)) {
          return;
        }

        const rowLine = cells.map(escapeCsvCell).join(',');
        const isHeaderRow = isUndefined(headerLine);

        headerLine ??= rowLine;

        if (currentRowIndex < firstRowIndex) {
          return;
        }

        const rowBlock = isSheetTitleWritten
          ? rowLine
          : [
              ...(partWriter.isEmpty() ? [] : ['']),
              sheetTitle,
              ...(isHeaderRow ? [] : [headerLine]),
              rowLine,
            ].join('\n');

        if (partWriter.tryAppend(rowBlock)) {
          isSheetTitleWritten = true;
          hasWrittenRow = true;

          return;
        }

        if (!partWriter.isEmpty()) {
          nextOffset = currentRowIndex;

          return;
        }

        partWriter.appendTruncated({
          block: rowBlock,
          truncationNote: '\n[The rest of this row is too long to read]',
        });
        hasWrittenRow = true;
        nextOffset = currentRowIndex + 1;
      },
    });

    if (!isUndefined(nextOffset)) {
      return {
        text: partWriter.getText(),
        nextOffset,
        nextSheetName: sheet.name,
      };
    }

    if (firstRowIndex > 0 && firstRowIndex >= rowIndex) {
      throw new FileTextExtractionError(
        `Offset ${offset} is past the end of the sheet "${sheet.name}", which has ${rowIndex} rows`,
        'OFFSET_OUT_OF_RANGE',
      );
    }
  }

  if (isFirstPart && !hasWrittenRow) {
    throw new FileTextExtractionError(
      'The workbook holds no text',
      'FILE_HAS_NO_TEXT',
    );
  }

  return { text: partWriter.getText() };
};
