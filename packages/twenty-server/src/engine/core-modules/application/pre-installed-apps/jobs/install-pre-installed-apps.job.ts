import { Logger } from '@nestjs/common';

import {
  INSTALL_PRE_INSTALLED_APPS_INITIAL_WAIT_DELAY_MILLISECONDS,
  INSTALL_PRE_INSTALLED_APPS_JOB_NAME,
  INSTALL_PRE_INSTALLED_APPS_MAX_DEFERRED_OPERATIONS_WAIT_ATTEMPTS,
  INSTALL_PRE_INSTALLED_APPS_MAX_WAIT_DELAY_MILLISECONDS,
  type InstallPreInstalledAppsJobData,
} from 'src/engine/core-modules/application/pre-installed-apps/jobs/install-pre-installed-apps.job-constants';
import { PreInstalledAppsService } from 'src/engine/core-modules/application/pre-installed-apps/pre-installed-apps.service';
import { Process } from 'src/engine/core-modules/message-queue/decorators/process.decorator';
import { Processor } from 'src/engine/core-modules/message-queue/decorators/processor.decorator';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { InFlightDeferredWorkspaceOperationsService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/in-flight-deferred-workspace-operations.service';

@Processor(MessageQueue.workspaceQueue)
export class InstallPreInstalledAppsJob {
  private readonly logger = new Logger(InstallPreInstalledAppsJob.name);

  constructor(
    private readonly preInstalledAppsService: PreInstalledAppsService,
    private readonly inFlightDeferredWorkspaceOperationsService: InFlightDeferredWorkspaceOperationsService,
  ) {}

  @Process(INSTALL_PRE_INSTALLED_APPS_JOB_NAME)
  async handle({
    workspaceId,
    deferredOperationsWaitAttempt = 0,
  }: InstallPreInstalledAppsJobData): Promise<void> {
    // An install refused mid-way rolls back, so wait for activation's deferred schema work without using failure retries.
    const shouldWaitForDeferredOperations =
      deferredOperationsWaitAttempt <
        INSTALL_PRE_INSTALLED_APPS_MAX_DEFERRED_OPERATIONS_WAIT_ATTEMPTS &&
      (await this.inFlightDeferredWorkspaceOperationsService.hasSchemaAffectingOperationsInProgress(
        workspaceId,
      ));

    if (shouldWaitForDeferredOperations) {
      await this.preInstalledAppsService.enqueueInstallOnWorkspace({
        workspaceId,
        deferredOperationsWaitAttempt: deferredOperationsWaitAttempt + 1,
        delayMilliseconds: Math.min(
          INSTALL_PRE_INSTALLED_APPS_INITIAL_WAIT_DELAY_MILLISECONDS *
            2 ** deferredOperationsWaitAttempt,
          INSTALL_PRE_INSTALLED_APPS_MAX_WAIT_DELAY_MILLISECONDS,
        ),
      });

      return;
    }

    this.logger.log(
      `Installing pre-installed apps on workspace ${workspaceId}`,
    );

    await this.preInstalledAppsService.installOnWorkspace(workspaceId);
  }
}
