import { isDefined } from 'twenty-shared/utils';
import { type DataSource } from 'typeorm';

const REWRITE_BATCH_SIZE = 100;

type StoredWorkflowRunFlow = { id: string; flow: unknown };

// Reads and compares state->'flow' only, so step results in stepInfos never leave the database
export const rewriteWorkflowRunFlowsWithCompareAndSet = async ({
  dataSource,
  isDryRun,
  workflowRunTable,
  mapFlow,
}: {
  dataSource: DataSource;
  isDryRun: boolean;
  workflowRunTable: string;
  mapFlow: (row: StoredWorkflowRunFlow) => {
    flow: unknown;
    hasChanged: boolean;
  };
}): Promise<number> => {
  let rewrittenRowCount = 0;
  let afterRowId: string | undefined;

  while (true) {
    const rows: StoredWorkflowRunFlow[] = await dataSource.query(
      `SELECT id, state->'flow' AS flow FROM ${workflowRunTable} WHERE state->'flow' IS NOT NULL${isDefined(afterRowId) ? ' AND id > $1' : ''} ORDER BY id LIMIT ${REWRITE_BATCH_SIZE}`,
      isDefined(afterRowId) ? [afterRowId] : [],
    );

    const rewrites = rows.flatMap((row) => {
      const { flow, hasChanged } = mapFlow(row);

      return hasChanged ? [{ id: row.id, from: row.flow, to: flow }] : [];
    });

    if (isDryRun) {
      rewrittenRowCount += rewrites.length;
    } else if (rewrites.length > 0) {
      const [, updatedRowCount]: [unknown, number] = await dataSource.query(
        `UPDATE ${workflowRunTable} AS target SET state = jsonb_set(target.state, '{flow}', rewrite."to") FROM jsonb_to_recordset($1::jsonb) AS rewrite(id uuid, "from" jsonb, "to" jsonb) WHERE target.id = rewrite.id AND target.state->'flow' = rewrite."from"`,
        [JSON.stringify(rewrites)],
      );

      rewrittenRowCount += updatedRowCount;
    }

    if (rows.length < REWRITE_BATCH_SIZE) {
      return rewrittenRowCount;
    }

    afterRowId = rows[rows.length - 1].id;
  }
};
