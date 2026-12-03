import { type ObjectLiteral, type Repository } from 'typeorm';

const MAX_ROWS_PER_INSERT = 500;

export const insertInChunks = async ({
  repository,
  rows,
  shouldStayWithPreviousRow,
}: {
  repository: Repository<ObjectLiteral>;
  rows: ObjectLiteral[];
  shouldStayWithPreviousRow?: (args: {
    row: ObjectLiteral;
    previousRow: ObjectLiteral;
  }) => boolean;
}): Promise<void> => {
  let rowsChunk: ObjectLiteral[] = [];

  for (const row of rows) {
    const previousRow = rowsChunk[rowsChunk.length - 1];

    if (
      rowsChunk.length >= MAX_ROWS_PER_INSERT &&
      !(shouldStayWithPreviousRow?.({ row, previousRow }) ?? false)
    ) {
      await repository.insert(rowsChunk);
      rowsChunk = [];
    }

    rowsChunk.push(row);
  }

  if (rowsChunk.length > 0) {
    await repository.insert(rowsChunk);
  }
};
