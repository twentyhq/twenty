import { isDefined } from 'twenty-shared/utils';

const CELL_REFERENCE_COLUMN_PATTERN = /^[A-Z]+/;

export const getXlsxColumnIndex = (
  cellReference: string | undefined,
): number | undefined => {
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
