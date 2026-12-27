import { type TriggerRow } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';

import { BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY } from 'src/database/commands/upgrade-version-command/2-76/backfill-logic-function-and-agent-triggers-query.constant';

const toComparableRow = ({
  universalIdentifier,
  type,
  settings,
  isActive,
  targetSettings,
}: TriggerRow) => ({
  universalIdentifier,
  type,
  settings,
  isActive,
  targetSettings,
});

// Proves the upgrade backfill writes the rows the engine derives: it must put back the rows it is given, once deleted
export const expectBackfillToRestoreTriggerRows = async ({
  findTriggerRows,
}: {
  findTriggerRows: () => Promise<TriggerRow[]>;
}) => {
  const engineRows = await findTriggerRows();

  expect(engineRows.length).toBeGreaterThan(0);

  await globalThis.testDataSource.query(
    `DELETE FROM core."trigger" WHERE id = ANY($1)`,
    [engineRows.map(({ id }) => id)],
  );
  await globalThis.testDataSource.query(
    BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY,
  );

  const backfilledRows = await findTriggerRows();

  // The cached rows still carry the ids the engine gave them
  for (const { id, universalIdentifier } of engineRows) {
    await globalThis.testDataSource.query(
      `UPDATE core."trigger" SET id = $1 WHERE "universalIdentifier" = $2`,
      [id, universalIdentifier],
    );
  }

  expect(backfilledRows.map(toComparableRow)).toEqual(
    engineRows.map(toComparableRow),
  );

  const insertedByASecondRun = await globalThis.testDataSource.query(
    BACKFILL_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_QUERY,
  );

  expect(insertedByASecondRun).toEqual([]);
};
