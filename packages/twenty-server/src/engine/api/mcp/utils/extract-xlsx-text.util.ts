import { isDate } from '@sniptt/guards';
import { formatValueForCSV } from 'twenty-shared/utils';

export const extractXlsxText = async (fileBytes: Buffer): Promise<string> => {
  const { default: readXlsxFile } = await import('read-excel-file/node');

  const sheets = await readXlsxFile(fileBytes);

  return sheets
    .filter(({ data }) => data.length > 0)
    .map(({ sheet, data }) => {
      const csvRows = data.map((row) =>
        row
          .map((cellValue) =>
            formatValueForCSV(
              isDate(cellValue) ? cellValue.toISOString() : cellValue,
            ),
          )
          .join(','),
      );

      return `[Sheet ${sheet}]\n${csvRows.join('\n')}`;
    })
    .join('\n\n');
};
