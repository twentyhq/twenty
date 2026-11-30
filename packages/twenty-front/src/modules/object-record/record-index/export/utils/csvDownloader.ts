import { saveAs } from 'file-saver';
import {
  buildRecordExportColumns,
  formatRecordExportHeader,
  formatRecordExportRow,
} from 'twenty-shared/utils';

export const csvDownloader = ({
  filename,
  fields,
  rows,
}: {
  filename: string;
  fields: Parameters<typeof buildRecordExportColumns>[0];
  rows: Record<string, unknown>[];
}) => {
  const exportColumns = buildRecordExportColumns(fields);
  const blob = new Blob(
    [
      formatRecordExportHeader(exportColumns),
      ...rows.map((record) =>
        formatRecordExportRow({ columns: exportColumns, record }),
      ),
    ],
    { type: 'text/csv' },
  );

  saveAs(blob, filename);
};
