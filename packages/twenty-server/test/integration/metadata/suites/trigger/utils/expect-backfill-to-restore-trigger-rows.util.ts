import { type TriggerRow } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';

import { backfillLogicFunctionAndAgentTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-logic-function-and-agent-triggers.util';

type TriggerRowsBackfillResult = {
  insertedTriggerCountByWorkspaceId: Map<string, number>;
};

type TriggerRowsBackfill<
  TBackfillResult extends TriggerRowsBackfillResult = TriggerRowsBackfillResult,
> = (queryable: typeof globalThis.testDataSource) => Promise<TBackfillResult>;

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

// Deletes the rows the engine wrote and lets the upgrade backfill write them again.
// seedLegacyStores changes what the backfill reads and returns how to undo it
export const backfillDeletedTriggerRows = async <
  TBackfillResult extends TriggerRowsBackfillResult,
>({
  findTriggerRows,
  seedLegacyStores,
  backfill,
}: {
  findTriggerRows: () => Promise<TriggerRow[]>;
  seedLegacyStores?: () => Promise<() => Promise<void>>;
  backfill: TriggerRowsBackfill<TBackfillResult>;
}) => {
  const engineRows = await findTriggerRows();

  expect(engineRows.length).toBeGreaterThan(0);

  await globalThis.testDataSource.query(
    `DELETE FROM core."trigger" WHERE id = ANY($1)`,
    [engineRows.map(({ id }) => id)],
  );

  const restoreLegacyStores = await seedLegacyStores?.();
  const backfillResult = await backfill(globalThis.testDataSource);
  const backfilledRows = await findTriggerRows();

  await restoreLegacyStores?.();

  const secondBackfillResult = await backfill(globalThis.testDataSource);

  // The cached rows still carry the ids the engine gave them
  for (const { id, universalIdentifier } of engineRows) {
    await globalThis.testDataSource.query(
      `UPDATE core."trigger" SET id = $1 WHERE "universalIdentifier" = $2`,
      [id, universalIdentifier],
    );
  }

  return {
    engineRows: engineRows.map(toComparableRow),
    backfilledRows: backfilledRows.map(toComparableRow),
    backfillResult,
    secondBackfillResult,
  };
};

// Proves the upgrade backfill writes the rows the engine derives: it must put back the rows it is given, once deleted
export const expectBackfillToRestoreTriggerRows = async ({
  findTriggerRows,
  seedLegacyStores,
  backfill = backfillLogicFunctionAndAgentTriggers,
}: {
  findTriggerRows: () => Promise<TriggerRow[]>;
  seedLegacyStores?: () => Promise<() => Promise<void>>;
  backfill?: TriggerRowsBackfill;
}) => {
  const { engineRows, backfilledRows } = await backfillDeletedTriggerRows({
    findTriggerRows,
    seedLegacyStores,
    backfill,
  });

  expect(backfilledRows).toEqual(engineRows);

  const { insertedTriggerCountByWorkspaceId } = await backfill(
    globalThis.testDataSource,
  );

  expect(insertedTriggerCountByWorkspaceId.size).toBe(0);
};
