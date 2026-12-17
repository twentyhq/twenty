import { isNonEmptyString, isUndefined } from '@sniptt/guards';

import { type XlsxSheet } from 'src/engine/core-modules/file-text-extraction/types/xlsx-sheet.type';
import { readXlsxSheetRowsOrThrow } from 'src/engine/core-modules/file-text-extraction/utils/read-xlsx-sheet-rows-or-throw.util';

export const readXlsxSheetOverviewOrThrow = async ({
  sheet,
  sharedStrings,
}: {
  sheet: XlsxSheet;
  sharedStrings: string[];
}): Promise<string> => {
  let cellRange: string | undefined;
  let headerCells: string[] | undefined;

  await readXlsxSheetRowsOrThrow({
    entry: sheet.entry,
    sharedStrings,
    shouldStop: () => !isUndefined(headerCells),
    onDimension: (dimension) => {
      cellRange = dimension;
    },
    onRow: (cells) => {
      if (cells.some(isNonEmptyString)) {
        headerCells = cells;
      }
    },
  });

  if (isUndefined(headerCells)) {
    return `- "${sheet.name}": empty`;
  }

  const range = isNonEmptyString(cellRange) ? ` (${cellRange})` : '';

  return `- "${sheet.name}"${range}, first row: ${headerCells.join(', ')}`;
};
