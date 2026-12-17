import { isNull } from '@sniptt/guards';

export const getXlsxColumnIndex = (
  cellReference: string | undefined,
): number | undefined => {
  const columnLetters = /^[A-Z]+/.exec(cellReference ?? '');

  if (isNull(columnLetters)) {
    return undefined;
  }

  return (
    [...columnLetters[0]].reduce(
      (columnNumber, letter) => columnNumber * 26 + letter.charCodeAt(0) - 64,
      0,
    ) - 1
  );
};
