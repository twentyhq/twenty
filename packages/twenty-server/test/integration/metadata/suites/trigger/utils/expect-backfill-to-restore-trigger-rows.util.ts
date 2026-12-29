import { type TriggerRowsBackfill } from 'test/integration/metadata/suites/trigger/types/trigger-rows-backfill.type';
import { backfillDeletedTriggerRows } from 'test/integration/metadata/suites/trigger/utils/backfill-deleted-trigger-rows.util';
import { type TriggerRow } from 'test/integration/metadata/suites/trigger/utils/find-trigger-rows.util';

import { backfillLogicFunctionAndAgentTriggers } from 'src/database/commands/upgrade-version-command/2-76/utils/backfill-logic-function-and-agent-triggers.util';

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
