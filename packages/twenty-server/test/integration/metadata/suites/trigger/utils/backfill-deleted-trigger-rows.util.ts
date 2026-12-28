import {
  type TriggerRowsBackfill,
  type TriggerRowsBackfillResult,
} from 'test/integration/metadata/suites/trigger/types/trigger-rows-backfill.type';
import { type TriggerRow } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';

const toComparableRow = ({
  universalIdentifier,
  type,
  settings,
  isActive,
  targetSettings,
}: Pick<
  TriggerRow,
  'universalIdentifier' | 'type' | 'settings' | 'isActive' | 'targetSettings'
>) => ({
  universalIdentifier,
  type,
  settings,
  isActive,
  targetSettings,
});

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
