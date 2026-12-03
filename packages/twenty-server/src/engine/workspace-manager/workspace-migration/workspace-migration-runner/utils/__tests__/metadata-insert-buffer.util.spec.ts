import { type QueryRunner } from 'typeorm';

import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import {
  attachMetadataInsertBuffer,
  findMetadataInsertBuffer,
  MetadataInsertBufferFlushError,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/metadata-insert-buffer.util';

type ExecutedQuery = { query: string; parameters?: unknown[] };

const buildQueryRunner = ({ failingQuery }: { failingQuery?: string } = {}) => {
  const executedQueries: ExecutedQuery[] = [];

  const query = jest.fn(async (sql: string, parameters?: unknown[]) => {
    executedQueries.push({ query: sql, parameters });

    if (sql === failingQuery) {
      throw new Error('duplicate key value violates unique constraint');
    }

    return [];
  });

  const createQueryBuilder = () => {
    let entityName = '';

    const insertQueryBuilder = {
      insert: () => insertQueryBuilder,
      into: (entity: { name: string }) => {
        entityName = entity.name;

        return insertQueryBuilder;
      },
      values: (rows: unknown[]) => ({
        getQueryAndParameters: () => [`INSERT ${entityName}`, rows],
      }),
    };

    return insertQueryBuilder;
  };

  const queryRunner = {
    query,
    manager: { createQueryBuilder },
  } as unknown as QueryRunner;

  return { queryRunner, executedQueries, originalQuery: query };
};

const buildRows = (prefix: string, count: number) =>
  Array.from({ length: count }, (_, index) => ({
    universalIdentifier: `${prefix}-${index}`,
  }));

const viewEntityName = ALL_METADATA_ENTITY_BY_METADATA_NAME.view.name;
const viewFieldEntityName = ALL_METADATA_ENTITY_BY_METADATA_NAME.viewField.name;

describe('attachMetadataInsertBuffer', () => {
  it('should insert consecutive rows of one metadata name together and keep the order of metadata names', async () => {
    const { queryRunner, executedQueries } = buildQueryRunner();
    const metadataInsertBuffer = attachMetadataInsertBuffer(queryRunner);

    metadataInsertBuffer.add('view', buildRows('view-a', 1));
    metadataInsertBuffer.add('view', buildRows('view-b', 1));
    metadataInsertBuffer.add('viewField', buildRows('view-field', 2));
    metadataInsertBuffer.add('view', buildRows('view-c', 1));

    await metadataInsertBuffer.flush();

    expect(
      executedQueries.map(({ query, parameters }) => [
        query,
        (parameters as { universalIdentifier: string }[]).map(
          (row) => row.universalIdentifier,
        ),
      ]),
    ).toEqual([
      [`INSERT ${viewEntityName}`, ['view-a-0', 'view-b-0']],
      [`INSERT ${viewFieldEntityName}`, ['view-field-0', 'view-field-1']],
      [`INSERT ${viewEntityName}`, ['view-c-0']],
    ]);
  });

  it('should split a metadata name into statements of at most 500 rows', async () => {
    const { queryRunner, executedQueries } = buildQueryRunner();
    const metadataInsertBuffer = attachMetadataInsertBuffer(queryRunner);

    metadataInsertBuffer.add('viewField', buildRows('view-field', 1001));

    await metadataInsertBuffer.flush();

    expect(executedQueries.map(({ parameters }) => parameters?.length)).toEqual(
      [500, 500, 1],
    );
  });

  it('should insert pending rows before running any other query', async () => {
    const { queryRunner, executedQueries } = buildQueryRunner();
    const metadataInsertBuffer = attachMetadataInsertBuffer(queryRunner);

    metadataInsertBuffer.add('view', buildRows('view', 1));

    await queryRunner.query('CREATE TABLE workspace_schema.person ()');

    expect(executedQueries.map(({ query }) => query)).toEqual([
      `INSERT ${viewEntityName}`,
      'CREATE TABLE workspace_schema.person ()',
    ]);
  });

  it('should insert pending rows once when queries run concurrently', async () => {
    const { queryRunner, executedQueries } = buildQueryRunner();
    const metadataInsertBuffer = attachMetadataInsertBuffer(queryRunner);

    metadataInsertBuffer.add('view', buildRows('view', 1));

    await Promise.all([
      queryRunner.query('SELECT 1'),
      queryRunner.query('SELECT 2'),
      metadataInsertBuffer.flush(),
    ]);

    expect(executedQueries.map(({ query }) => query)).toEqual([
      `INSERT ${viewEntityName}`,
      'SELECT 1',
      'SELECT 2',
    ]);
  });

  it('should name the metadata and rows of a failed insert', async () => {
    const { queryRunner } = buildQueryRunner({
      failingQuery: `INSERT ${viewFieldEntityName}`,
    });
    const metadataInsertBuffer = attachMetadataInsertBuffer(queryRunner);

    metadataInsertBuffer.add('viewField', buildRows('view-field', 12));

    const flushPromise = metadataInsertBuffer.flush();

    await expect(flushPromise).rejects.toBeInstanceOf(
      MetadataInsertBufferFlushError,
    );
    await expect(flushPromise).rejects.toThrow(
      'Failed to insert 12 buffered viewField rows (view-field-0, view-field-1, view-field-2, view-field-3, view-field-4, view-field-5, view-field-6, view-field-7, view-field-8, view-field-9 and 2 more): [metadata] duplicate key value violates unique constraint',
    );
  });

  it('should not retry a failed insert after detach', async () => {
    const { queryRunner, executedQueries, originalQuery } = buildQueryRunner({
      failingQuery: `INSERT ${viewEntityName}`,
    });
    const metadataInsertBuffer = attachMetadataInsertBuffer(queryRunner);

    metadataInsertBuffer.add('view', buildRows('view', 1));
    metadataInsertBuffer.add('viewField', buildRows('view-field', 1));

    await expect(metadataInsertBuffer.flush()).rejects.toBeInstanceOf(
      MetadataInsertBufferFlushError,
    );

    metadataInsertBuffer.detach();

    await queryRunner.query('ROLLBACK');

    expect(queryRunner.query).toBe(originalQuery);
    expect(executedQueries.map(({ query }) => query)).toEqual([
      `INSERT ${viewEntityName}`,
      'ROLLBACK',
    ]);
  });

  it('should drop pending rows and restore the query runner on detach', async () => {
    const { queryRunner, executedQueries, originalQuery } = buildQueryRunner();
    const metadataInsertBuffer = attachMetadataInsertBuffer(queryRunner);

    metadataInsertBuffer.add('view', buildRows('view', 1));
    metadataInsertBuffer.detach();

    await queryRunner.query('ROLLBACK');

    expect(queryRunner.query).toBe(originalQuery);
    expect(findMetadataInsertBuffer(queryRunner)).toBeUndefined();
    expect(executedQueries.map(({ query }) => query)).toEqual(['ROLLBACK']);
  });
});
