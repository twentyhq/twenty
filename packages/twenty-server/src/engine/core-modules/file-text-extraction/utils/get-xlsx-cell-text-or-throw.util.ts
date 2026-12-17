import { isNonEmptyString, isUndefined } from '@sniptt/guards';

import { FileTextExtractionError } from 'src/engine/core-modules/file-text-extraction/errors/file-text-extraction.error';

export const getXlsxCellTextOrThrow = ({
  cellType,
  cellValue,
  sharedStrings,
}: {
  cellType: string;
  cellValue: string;
  sharedStrings: string[];
}): string => {
  if (!isNonEmptyString(cellValue)) {
    return '';
  }

  switch (cellType) {
    case 's': {
      const sharedString = sharedStrings[Number(cellValue)];

      if (isUndefined(sharedString)) {
        throw new FileTextExtractionError(
          `A cell refers to shared string ${cellValue}, which the workbook does not have`,
          'FILE_CONTENT_UNREADABLE',
        );
      }

      return sharedString;
    }
    case 'b':
      return cellValue === '1' ? 'TRUE' : 'FALSE';
    default:
      return cellValue;
  }
};
