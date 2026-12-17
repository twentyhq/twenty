import { type File as ZipEntry } from 'unzipper';

import { getXlsxCellTextOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/get-xlsx-cell-text-or-throw.util';
import { getXlsxColumnIndex } from 'src/engine/core-modules/file-text-extraction/utils/get-xlsx-column-index.util';
import { getXmlLocalName } from 'src/engine/core-modules/file-text-extraction/utils/get-xml-local-name.util';
import { parseOfficeDocumentEntryOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/parse-office-document-entry-or-throw.util';

export const readXlsxSheetRowsOrThrow = async ({
  entry,
  sharedStrings,
  onDimension,
  onRow,
  shouldStop,
}: {
  entry: ZipEntry;
  sharedStrings: string[];
  onDimension?: (cellRange: string) => void;
  onRow: (cells: string[]) => void;
  shouldStop: () => boolean;
}): Promise<void> => {
  let cells: string[] = [];
  let cellType = 'n';
  let cellColumnIndex = 0;
  let cellValue = '';
  let isInValue = false;

  await parseOfficeDocumentEntryOrThrow({
    entry,
    shouldStop,
    onOpenTag: ({ name, attributes }) => {
      switch (getXmlLocalName(name)) {
        case 'dimension':
          onDimension?.(attributes.ref ?? '');
          break;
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
          cells[cellColumnIndex] = getXlsxCellTextOrThrow({
            cellType,
            cellValue,
            sharedStrings,
          });
          break;
        case 'row':
          if (!shouldStop()) {
            onRow(Array.from(cells, (cell) => cell ?? ''));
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
};
