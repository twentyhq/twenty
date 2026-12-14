import { isNonEmptyString } from '@sniptt/guards';
import { formatValueForCSV, isDefined } from 'twenty-shared/utils';
import { type File as ZipEntry } from 'unzipper';

import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/tool/file-text-extraction/exceptions/file-text-extraction.exception';
import { getXlsxColumnIndex } from 'src/engine/core-modules/tool/file-text-extraction/utils/get-xlsx-column-index.util';
import { getXmlLocalName } from 'src/engine/core-modules/tool/file-text-extraction/utils/get-xml-local-name.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/tool/file-text-extraction/utils/parse-office-document-entry-or-throw.util';

const getCellTextOrThrow = ({
  type,
  value,
  sharedStrings,
}: {
  type: string;
  value: string;
  sharedStrings: string[];
}): string => {
  if (!isNonEmptyString(value)) {
    return '';
  }

  switch (type) {
    case 's': {
      const sharedString = sharedStrings[Number(value)];

      if (!isDefined(sharedString)) {
        throw new FileTextExtractionException({
          message: `A cell refers to shared string ${value}, which the workbook does not have`,
          code: FileTextExtractionExceptionCode.FILE_CONTENT_UNREADABLE,
        });
      }

      return sharedString;
    }
    case 'b':
      return value === '1' ? 'TRUE' : 'FALSE';
    default:
      return value;
  }
};

export const readXlsxSheetRowsOrThrow = async ({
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
          cellColumnIndex = getXlsxColumnIndex(attributes.r) ?? cells.length;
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
          cells[cellColumnIndex] = getCellTextOrThrow({
            type: cellType,
            value: cellValue,
            sharedStrings,
          });
          break;
        case 'row':
          if (cells.some(isNonEmptyString)) {
            rows.push(Array.from(cells, formatValueForCSV).join(','));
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
