import { isDefined } from 'twenty-shared/utils';
import { type File as ZipEntry } from 'unzipper';

import { getXmlLocalName } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/get-xml-local-name.util';
import { openOfficeDocumentOrThrow } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/open-office-document-or-throw.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/parse-office-document-entry-or-throw.util';
import { readOrderedOfficePartsOrThrow } from 'src/engine/core-modules/tool/tools/read-file-tool/utils/read-ordered-office-parts-or-throw.util';

const CELL_REFERENCE_COLUMN_PATTERN = /^[A-Z]+/;

const getColumnIndex = (cellReference: string | undefined) => {
  const columnLetters = CELL_REFERENCE_COLUMN_PATTERN.exec(
    cellReference ?? '',
  )?.[0];

  if (!isDefined(columnLetters)) {
    return undefined;
  }

  return (
    [...columnLetters].reduce(
      (columnNumber, letter) => columnNumber * 26 + letter.charCodeAt(0) - 64,
      0,
    ) - 1
  );
};

const toCsvValue = (value: string) =>
  /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;

// Phonetic runs (rPh) hold furigana readings, not cell text
const readSharedStrings = async (
  entry: ZipEntry | undefined,
): Promise<string[]> => {
  const sharedStrings: string[] = [];

  if (!isDefined(entry)) {
    return sharedStrings;
  }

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

const readSheetRows = async ({
  entry,
  sharedStrings,
}: {
  entry: ZipEntry;
  sharedStrings: string[];
}): Promise<string> => {
  const rows: string[] = [];
  let cells: string[] = [];
  let cellType = 'n';
  let cellColumnIndex = 0;
  let cellValue = '';
  let isInValue = false;

  await parseOfficeDocumentEntryOrThrow({
    entry,
    onOpenTag: ({ name, attributes }) => {
      switch (getXmlLocalName(name)) {
        case 'row':
          cells = [];
          break;
        case 'c':
          cellType = attributes.t ?? 'n';
          cellColumnIndex = getColumnIndex(attributes.r) ?? cells.length;
          cellValue = '';
          break;
        case 'v':
        case 't':
          isInValue = true;
          break;
      }
    },
    onCloseTag: ({ name }) => {
      switch (getXmlLocalName(name)) {
        case 'v':
        case 't':
          isInValue = false;
          break;
        case 'c':
          switch (cellType) {
            case 's':
              cells[cellColumnIndex] = sharedStrings[Number(cellValue)] ?? '';
              break;
            case 'b':
              cells[cellColumnIndex] = cellValue === '1' ? 'TRUE' : 'FALSE';
              break;
            default:
              cells[cellColumnIndex] = cellValue;
          }
          break;
        case 'row':
          if (cells.some((cell) => cell !== '')) {
            rows.push(
              Array.from(cells, (cell) => toCsvValue(cell ?? '')).join(','),
            );
          }
          break;
      }
    },
    onText: (text) => {
      if (isInValue) {
        cellValue += text;
      }
    },
  });

  return rows.join('\n');
};

export const extractXlsxTextOrThrow = async (
  buffer: Buffer,
): Promise<string> => {
  const entries = await openOfficeDocumentOrThrow(buffer);
  const sharedStrings = await readSharedStrings(
    entries.get('xl/sharedStrings.xml'),
  );
  const sheets = await readOrderedOfficePartsOrThrow({
    entries,
    mainPartPath: 'xl/workbook.xml',
    partElementName: 'sheet',
  });

  const sheetTexts: string[] = [];

  for (const sheet of sheets) {
    const sheetRows = await readSheetRows({
      entry: sheet.entry,
      sharedStrings,
    });

    sheetTexts.push(`Sheet: ${sheet.name ?? ''}\n${sheetRows}`);
  }

  return sheetTexts.join('\n\n');
};
