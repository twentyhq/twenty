import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798388197578-reconcile-logic-function-and-agent-triggers';
import { ReconcileWorkflowTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798399378478-reconcile-workflow-triggers';
import { RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-upgrade-command-name.constant';
import { RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-workflow-triggers-upgrade-command-name.constant';
import { type TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { type UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';
import { type WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const getWorkspaceCacheService = () =>
  getAppProviderByClassName<WorkspaceCacheService>('WorkspaceCacheService');

const TRIGGER_ROWS_RECONCILES = {
  LOGIC_FUNCTION_AND_AGENT: {
    upgradeCommandName:
      RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
    runDataMigration: () =>
      new ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand(
        getWorkspaceCacheService(),
      ).runDataMigration(globalThis.testDataSource),
  },
  WORKFLOW: {
    upgradeCommandName: RECONCILE_WORKFLOW_TRIGGERS_UPGRADE_COMMAND_NAME,
    runDataMigration: () =>
      new ReconcileWorkflowTriggersSlowInstanceCommand(
        getWorkspaceCacheService(),
      ).runDataMigration(globalThis.testDataSource),
  },
};

export type TriggerRowsReconcile = keyof typeof TRIGGER_ROWS_RECONCILES;

const getUpgradeMigrationService = () =>
  getAppProviderByClassName<UpgradeMigrationService>('UpgradeMigrationService');

const forgetReadiness = () =>
  getAppProviderByClassName<TriggerRowsReadinessService>(
    'TriggerRowsReadinessService',
  ).forgetReadiness();

const isTriggerRowsReconcileRecorded = (reconcile: TriggerRowsReconcile) =>
  getUpgradeMigrationService().isLastAttemptCompleted({
    name: TRIGGER_ROWS_RECONCILES[reconcile].upgradeCommandName,
    workspaceId: null,
  });

// Runs and records the reconcile as the upgrade does, or drops its record as if the upgrade had not run yet
export const setTriggerRowsReconcileRecorded = async ({
  reconcile,
  isRecorded,
}: {
  reconcile: TriggerRowsReconcile;
  isRecorded: boolean;
}) => {
  if ((await isTriggerRowsReconcileRecorded(reconcile)) === isRecorded) {
    return;
  }

  const { upgradeCommandName, runDataMigration } =
    TRIGGER_ROWS_RECONCILES[reconcile];

  if (!isRecorded) {
    await globalThis.testDataSource.query(
      `DELETE FROM core."upgradeMigration" WHERE name = $1`,
      [upgradeCommandName],
    );
    forgetReadiness();

    return;
  }

  await runDataMigration();
  await getUpgradeMigrationService().recordUpgradeMigration({
    name: upgradeCommandName,
    workspaceIds: [],
    isInstance: true,
    status: 'completed',
    executedByVersion: 'integration-test',
  });
  forgetReadiness();
};

// Returns how to put the records back as they were before the suite
export const setTriggerRowsReconcilesRecorded = async ({
  reconciles,
  isRecorded,
}: {
  reconciles: TriggerRowsReconcile[];
  isRecorded: boolean;
}): Promise<() => Promise<void>> => {
  const recordsBefore: {
    reconcile: TriggerRowsReconcile;
    isRecorded: boolean;
  }[] = [];

  for (const reconcile of reconciles) {
    recordsBefore.push({
      reconcile,
      isRecorded: await isTriggerRowsReconcileRecorded(reconcile),
    });
    await setTriggerRowsReconcileRecorded({ reconcile, isRecorded });
  }

  return async () => {
    for (const recordBefore of recordsBefore) {
      await setTriggerRowsReconcileRecorded(recordBefore);
    }
  };
};
