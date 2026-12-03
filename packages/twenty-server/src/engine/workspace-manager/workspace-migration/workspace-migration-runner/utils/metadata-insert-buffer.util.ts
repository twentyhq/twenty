import chunk from 'lodash.chunk';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';
import { type ObjectLiteral, type QueryRunner } from 'typeorm';

import { ALL_METADATA_ENTITY_BY_METADATA_NAME } from 'src/engine/metadata-modules/flat-entity/constant/all-metadata-entity-by-metadata-name.constant';
import { formatWorkspaceMigrationRunnerExecutionErrors } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/utils/format-workspace-migration-runner-execution-errors.util';

const METADATA_INSERT_BUFFER_CHUNK_SIZE = 500;
const MAX_UNIVERSAL_IDENTIFIERS_IN_ERROR = 10;

export class MetadataInsertBufferFlushError extends Error {
  readonly cause: unknown;

  constructor({
    metadataName,
    rows,
    cause,
  }: {
    metadataName: AllMetadataName;
    rows: ObjectLiteral[];
    cause: unknown;
  }) {
    const universalIdentifiers = rows
      .slice(0, MAX_UNIVERSAL_IDENTIFIERS_IN_ERROR)
      .map((row) => row.universalIdentifier)
      .join(', ');
    const remainingRowCount = rows.length - MAX_UNIVERSAL_IDENTIFIERS_IN_ERROR;

    super(
      `Failed to insert ${rows.length} buffered ${metadataName} rows (${universalIdentifiers}${remainingRowCount > 0 ? ` and ${remainingRowCount} more` : ''}): ${formatWorkspaceMigrationRunnerExecutionErrors({ metadata: cause })}`,
    );
    this.name = 'MetadataInsertBufferFlushError';
    this.cause = cause;
  }
}

type PendingMetadataInsert = {
  metadataName: AllMetadataName;
  rows: ObjectLiteral[];
};

export type MetadataInsertBuffer = {
  add: (metadataName: AllMetadataName, rows: ObjectLiteral[]) => void;
  flush: () => Promise<void>;
  detach: () => void;
};

const metadataInsertBufferByQueryRunner = new WeakMap<
  QueryRunner,
  MetadataInsertBuffer
>();

export const findMetadataInsertBuffer = (
  queryRunner: QueryRunner,
): MetadataInsertBuffer | undefined =>
  metadataInsertBufferByQueryRunner.get(queryRunner);

export const attachMetadataInsertBuffer = (
  queryRunner: QueryRunner,
): MetadataInsertBuffer => {
  const originalQuery = queryRunner.query;
  const runQuery = originalQuery.bind(queryRunner) as QueryRunner['query'];

  let pendingInserts: PendingMetadataInsert[] = [];
  let flushInProgress: Promise<void> | undefined;

  const insertPendingRows = async (inserts: PendingMetadataInsert[]) => {
    for (const { metadataName, rows } of inserts) {
      for (const rowsChunk of chunk(rows, METADATA_INSERT_BUFFER_CHUNK_SIZE)) {
        const [query, parameters] = queryRunner.manager
          .createQueryBuilder()
          .insert()
          .into(ALL_METADATA_ENTITY_BY_METADATA_NAME[metadataName])
          .values(rowsChunk)
          .getQueryAndParameters();

        try {
          await runQuery(query, parameters);
        } catch (error) {
          throw new MetadataInsertBufferFlushError({
            metadataName,
            rows: rowsChunk,
            cause: error,
          });
        }
      }
    }
  };

  const flush = async () => {
    while (isDefined(flushInProgress) || pendingInserts.length > 0) {
      if (isDefined(flushInProgress)) {
        await flushInProgress;
        continue;
      }

      const insertsToFlush = pendingInserts;

      pendingInserts = [];
      flushInProgress = insertPendingRows(insertsToFlush).finally(() => {
        flushInProgress = undefined;
      });

      await flushInProgress;
    }
  };

  const metadataInsertBuffer: MetadataInsertBuffer = {
    add: (metadataName, rows) => {
      const lastPendingInsert = pendingInserts[pendingInserts.length - 1];

      if (lastPendingInsert?.metadataName === metadataName) {
        lastPendingInsert.rows.push(...rows);

        return;
      }

      pendingInserts.push({ metadataName, rows: [...rows] });
    },
    flush,
    detach: () => {
      pendingInserts = [];
      queryRunner.query = originalQuery;
      metadataInsertBufferByQueryRunner.delete(queryRunner);
    },
  };

  queryRunner.query = (async (
    query: string,
    parameters?: unknown[],
    useStructuredResult?: boolean,
  ) => {
    await flush();

    return useStructuredResult === true
      ? runQuery(query, parameters, true)
      : runQuery(query, parameters);
  }) as QueryRunner['query'];

  metadataInsertBufferByQueryRunner.set(queryRunner, metadataInsertBuffer);

  return metadataInsertBuffer;
};
