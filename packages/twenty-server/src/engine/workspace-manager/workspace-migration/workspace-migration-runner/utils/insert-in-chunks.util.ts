import chunk from 'lodash.chunk';
import { type ObjectLiteral, type Repository } from 'typeorm';

const MAX_ROWS_PER_INSERT = 500;

export const insertInChunks = async ({
  repository,
  rows,
}: {
  repository: Repository<ObjectLiteral>;
  rows: ObjectLiteral[];
}): Promise<void> => {
  for (const rowsChunk of chunk(rows, MAX_ROWS_PER_INSERT)) {
    await repository.insert(rowsChunk);
  }
};
