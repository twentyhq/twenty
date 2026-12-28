import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { LEGACY_TRIGGER_TARGET_TYPES } from 'src/engine/core-modules/trigger/constants/legacy-trigger-target-types.constant';
import { TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS } from 'src/engine/core-modules/trigger/constants/trigger-rows-readiness-recheck-interval-ms.constant';
import { TRIGGER_ROWS_RECONCILE_UPGRADE_COMMAND_NAME_BY_TARGET_TYPE } from 'src/engine/core-modules/trigger/constants/trigger-rows-reconcile-upgrade-command-name-by-target-type.constant';
import { type LegacyTriggerTargetType } from 'src/engine/core-modules/trigger/types/legacy-trigger-target-type.type';
import { UpgradeMigrationService } from 'src/engine/core-modules/upgrade/services/upgrade-migration.service';

type ReadinessCheck = {
  startedAt: number;
  isReady: Promise<boolean>;
};

// TODO(@FelixMalfait): remove in 2.78 with the trigger rows fence. A pod reads its upgrade cursor only at start, hence this read
@Injectable()
export class TriggerRowsReadinessService {
  private readonly logger = new Logger(TriggerRowsReadinessService.name);

  private readonly readyUpgradeCommandNames = new Set<string>();

  private readonly lastCheckByUpgradeCommandName = new Map<
    string,
    ReadinessCheck
  >();

  constructor(
    private readonly upgradeMigrationService: UpgradeMigrationService,
  ) {}

  async areTriggerRowsReady(
    targetType: LegacyTriggerTargetType,
  ): Promise<boolean> {
    const upgradeCommandName =
      TRIGGER_ROWS_RECONCILE_UPGRADE_COMMAND_NAME_BY_TARGET_TYPE[targetType];

    if (this.readyUpgradeCommandNames.has(upgradeCommandName)) {
      return true;
    }

    const lastCheck =
      this.lastCheckByUpgradeCommandName.get(upgradeCommandName);

    if (
      isDefined(lastCheck) &&
      Date.now() - lastCheck.startedAt <
        TRIGGER_ROWS_READINESS_RECHECK_INTERVAL_MS
    ) {
      return lastCheck.isReady;
    }

    const isReady = this.isUpgradeCommandCompleted(upgradeCommandName);

    this.lastCheckByUpgradeCommandName.set(upgradeCommandName, {
      startedAt: Date.now(),
      isReady,
    });

    return isReady;
  }

  async findTargetTypesWithoutReadyTriggerRows(): Promise<
    LegacyTriggerTargetType[]
  > {
    const areTriggerRowsReady = await Promise.all(
      LEGACY_TRIGGER_TARGET_TYPES.map((targetType) =>
        this.areTriggerRowsReady(targetType),
      ),
    );

    return LEGACY_TRIGGER_TARGET_TYPES.filter(
      (_, index) => !areTriggerRowsReady[index],
    );
  }

  // An instance command is never undone, so only a test that drops its record needs this
  forgetReadiness(): void {
    this.readyUpgradeCommandNames.clear();
    this.lastCheckByUpgradeCommandName.clear();
  }

  private async isUpgradeCommandCompleted(
    upgradeCommandName: string,
  ): Promise<boolean> {
    try {
      const isCompleted =
        await this.upgradeMigrationService.isLastAttemptCompleted({
          name: upgradeCommandName,
          workspaceId: null,
        });

      if (isCompleted) {
        this.readyUpgradeCommandNames.add(upgradeCommandName);
        this.logger.log(
          `${upgradeCommandName} is recorded as completed: triggers are now dispatched from their rows`,
        );
      }

      return isCompleted;
    } catch (error) {
      // A failed read must not drop a firing: the legacy stores still hold every trigger, and the read is retried
      this.logger.error(
        `Failed to read whether ${upgradeCommandName} completed, dispatching from the legacy stores: ${error}`,
        error instanceof Error ? error.stack : undefined,
      );

      return false;
    }
  }
}
