import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand } from 'src/database/commands/upgrade-version-command/2-77/2-77-instance-command-slow-1798388197578-reconcile-logic-function-and-agent-triggers';
import { RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME } from 'src/database/commands/upgrade-version-command/2-77/reconcile-logic-function-and-agent-triggers-upgrade-command-name.constant';
import { type TriggerRowsReadinessService } from 'src/engine/core-modules/trigger/services/trigger-rows-readiness.service';
import { type UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';

const getUpgradeMigrationService = () =>
  getAppProviderByClassName<UpgradeMigrationService>('UpgradeMigrationService');

const forgetReadiness = () =>
  getAppProviderByClassName<TriggerRowsReadinessService>(
    'TriggerRowsReadinessService',
  ).forgetReadiness();

export const isLogicFunctionAndAgentTriggersReconcileRecorded = () =>
  getUpgradeMigrationService().isLastAttemptCompleted({
    name: RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
    workspaceId: null,
  });

// Runs and records the reconcile as the upgrade does, or drops its record as if the upgrade had not run yet
export const setLogicFunctionAndAgentTriggersReconcileRecorded = async (
  isRecorded: boolean,
) => {
  if (
    (await isLogicFunctionAndAgentTriggersReconcileRecorded()) === isRecorded
  ) {
    return;
  }

  if (!isRecorded) {
    await globalThis.testDataSource.query(
      `DELETE FROM core."upgradeMigration" WHERE name = $1`,
      [RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME],
    );
    forgetReadiness();

    return;
  }

  await new ReconcileLogicFunctionAndAgentTriggersSlowInstanceCommand(
    getAppProviderByClassName('WorkspaceCacheService'),
  ).runDataMigration(globalThis.testDataSource);
  await getUpgradeMigrationService().recordUpgradeMigration({
    name: RECONCILE_LOGIC_FUNCTION_AND_AGENT_TRIGGERS_UPGRADE_COMMAND_NAME,
    workspaceIds: [],
    isInstance: true,
    status: 'completed',
    executedByVersion: 'integration-test',
  });
  forgetReadiness();
};
