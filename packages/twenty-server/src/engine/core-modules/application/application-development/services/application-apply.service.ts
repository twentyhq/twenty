import { setTimeout as delay } from 'node:timers/promises';

import { Injectable } from '@nestjs/common';

import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { ApplicationDevelopmentService } from 'src/engine/core-modules/application/application-development/application-development.service';
import { APPLICATION_APPLY_DEFERRED_OPERATIONS } from 'src/engine/core-modules/application/application-development/constants/application-apply-deferred-operations.constant';
import { ApplicationApplyStep } from 'src/engine/core-modules/application/application-development/enums/application-apply-step.enum';
import { type ApplicationApplyProgress } from 'src/engine/core-modules/application/application-development/types/application-apply-progress.type';
import { type ApplicationApplyResult } from 'src/engine/core-modules/application/application-development/types/application-apply-result.type';
import { type ApplyApplicationJobData } from 'src/engine/core-modules/application/application-development/types/apply-application-job-data.type';
import { ApplicationInstallService } from 'src/engine/core-modules/application/application-install/application-install.service';
import { ApplicationUninstallRunnerService } from 'src/engine/core-modules/application/application-install/services/application-uninstall-runner.service';
import { InstalledApplicationsService } from 'src/engine/core-modules/application/application-manifest/services/installed-applications.service';
import { type InstalledApplicationChange } from 'src/engine/core-modules/application/application-manifest/types/installed-application-change.type';
import { MarketplaceQueryService } from 'src/engine/core-modules/application/application-marketplace/marketplace-query.service';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { InstalledApplicationChangeType } from 'src/engine/core-modules/application/enums/installed-application-change-type.enum';
import { type MessageQueueJobProgressContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';
import { getQueueJobProgressPercentage } from 'src/engine/core-modules/message-queue/utils/get-queue-job-progress-percentage.util';
import { InFlightDeferredWorkspaceOperationsService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/in-flight-deferred-workspace-operations.service';

type ApplyApplicationInput = Omit<ApplyApplicationJobData, 'result'>;

type ReportProgress = (progress: ApplicationApplyProgress) => Promise<void>;

@Injectable()
export class ApplicationApplyService {
  constructor(
    private readonly applicationDevelopmentService: ApplicationDevelopmentService,
    private readonly applicationInstallService: ApplicationInstallService,
    private readonly applicationService: ApplicationService,
    private readonly applicationUninstallRunnerService: ApplicationUninstallRunnerService,
    private readonly inFlightDeferredWorkspaceOperationsService: InFlightDeferredWorkspaceOperationsService,
    private readonly installedApplicationsService: InstalledApplicationsService,
    private readonly marketplaceQueryService: MarketplaceQueryService,
  ) {}

  // Every change is computed from the current state of the workspace, so a run
  // that follows an interrupted one only does what is left.
  async applyApplication({
    previousResult,
    saveResult,
    updateProgress,
    ...input
  }: ApplyApplicationInput & {
    previousResult?: ApplicationApplyResult;
    saveResult: (result: ApplicationApplyResult) => Promise<void>;
    updateProgress: MessageQueueJobProgressContext['updateProgress'];
  }): Promise<void> {
    const { workspaceId, manifest, inferDeletionFromMissingEntities } = input;
    const approvedUniversalIdentifiers = new Set(
      input.approvedDeletionUniversalIdentifiers,
    );
    const isUnapproved = ({
      universalIdentifier,
    }: {
      universalIdentifier: string;
    }) => !approvedUniversalIdentifiers.has(universalIdentifier);
    const result: ApplicationApplyResult = {
      appliedApplicationChanges:
        previousResult?.appliedApplicationChanges ?? [],
      appliedActions: previousResult?.appliedActions,
      unapprovedUninstalls: [],
      unapprovedActions: [],
    };

    const applyChanges = async (
      step: ApplicationApplyStep,
      changes: InstalledApplicationChange[],
    ) => {
      for (const change of changes) {
        await this.applyInstalledApplicationChange({
          change,
          step,
          workspaceId,
          reportProgress: updateProgress,
        });
        result.appliedApplicationChanges.push(change);
        await saveResult(result);
      }
    };

    const changes = await this.findInstalledApplicationChanges(input);

    result.unapprovedUninstalls = changes.filter(
      (change) =>
        change.type === InstalledApplicationChangeType.UNINSTALL &&
        isUnapproved(change),
    );

    if (isNonEmptyArray(result.unapprovedUninstalls)) {
      return saveResult(result);
    }

    await applyChanges(
      ApplicationApplyStep.APPLICATION_INSTALLS,
      changes.filter(
        ({ type }) => type !== InstalledApplicationChangeType.UNINSTALL,
      ),
    );

    await updateProgress({ step: ApplicationApplyStep.METADATA_SYNC });
    await this.waitForDeferredOperationsOrThrow(workspaceId);

    const { appliedActions, unapprovedActions } =
      await this.applicationDevelopmentService.syncApplicationWithApprovedDeletions(
        {
          manifest,
          workspaceId,
          inferDeletionFromMissingEntities,
          approvedUniversalIdentifiers,
        },
      );

    if (isNonEmptyArray(unapprovedActions)) {
      return saveResult({ ...result, unapprovedActions });
    }

    result.appliedActions = [
      ...(result.appliedActions ?? []),
      ...appliedActions,
    ];
    await saveResult(result);

    if (
      !changes.some(
        ({ type }) => type === InstalledApplicationChangeType.UNINSTALL,
      )
    ) {
      return;
    }

    const uninstalls = (
      await this.findInstalledApplicationChanges(input)
    ).filter(({ type }) => type === InstalledApplicationChangeType.UNINSTALL);

    result.unapprovedUninstalls = uninstalls.filter(isUnapproved);

    if (isNonEmptyArray(result.unapprovedUninstalls)) {
      return saveResult(result);
    }

    await applyChanges(ApplicationApplyStep.APPLICATION_UNINSTALLS, uninstalls);
  }

  private async findInstalledApplicationChanges({
    workspaceId,
    manifest,
    installedApplications,
    inferDeletionFromMissingEntities,
  }: ApplyApplicationInput): Promise<InstalledApplicationChange[]> {
    if (!isDefined(installedApplications)) {
      return [];
    }

    return this.installedApplicationsService.findChangesOrThrow({
      workspaceId,
      applicationUniversalIdentifier: manifest.application.universalIdentifier,
      installedApplications,
      shouldUninstallUndeclaredApplications: inferDeletionFromMissingEntities,
      manifest,
    });
  }

  private async applyInstalledApplicationChange({
    change,
    step,
    workspaceId,
    reportProgress,
  }: {
    change: InstalledApplicationChange;
    step: ApplicationApplyStep;
    workspaceId: string;
    reportProgress: ReportProgress;
  }): Promise<void> {
    const { type, universalIdentifier, targetVersion } = change;
    const updateProgress = (progress?: number | object) =>
      reportProgress({
        step,
        currentApplicationChange: change,
        percentage: getQueueJobProgressPercentage(progress),
      });

    await updateProgress();

    switch (type) {
      case InstalledApplicationChangeType.INSTALL:
      case InstalledApplicationChangeType.UPGRADE: {
        const { id: appRegistrationId } =
          await this.marketplaceQueryService.findRegistrationByUniversalIdentifier(
            universalIdentifier,
          );

        await this.waitForDeferredOperationsOrThrow(workspaceId);
        await this.applicationInstallService.installApplication({
          appRegistrationId,
          version: targetVersion ?? undefined,
          workspaceId,
          hasUserApprovedCapabilities: true,
          updateProgress,
        });

        return;
      }
      case InstalledApplicationChangeType.UNINSTALL:
        await this.waitForDeferredOperationsOrThrow(workspaceId);
        await this.applicationUninstallRunnerService.uninstallApplication({
          universalIdentifier,
          workspaceId,
          updateProgress,
        });

        return;
      case InstalledApplicationChangeType.ENABLE_AUTO_UPGRADE:
      case InstalledApplicationChangeType.DISABLE_AUTO_UPGRADE: {
        const { id } = await this.applicationService.findOneApplicationOrThrow({
          universalIdentifier,
          workspaceId,
        });

        await this.applicationService.update(id, {
          autoUpgrade:
            type === InstalledApplicationChangeType.ENABLE_AUTO_UPGRADE,
          workspaceId,
        });
      }
    }
  }

  // Schema changes are refused while the ones a previous step deferred are still running
  private async waitForDeferredOperationsOrThrow(
    workspaceId: string,
  ): Promise<void> {
    const deadline =
      Date.now() + APPLICATION_APPLY_DEFERRED_OPERATIONS.TIMEOUT_MS;

    while (
      await this.inFlightDeferredWorkspaceOperationsService.hasSchemaAffectingOperationsInProgress(
        workspaceId,
      )
    ) {
      if (Date.now() >= deadline) {
        throw new ApplicationException(
          `Deferred schema operations were still running on workspace ${workspaceId} after ${APPLICATION_APPLY_DEFERRED_OPERATIONS.TIMEOUT_MS / 1_000}s`,
          ApplicationExceptionCode.APPLICATION_INSTALLATION_FAILED,
        );
      }

      await delay(APPLICATION_APPLY_DEFERRED_OPERATIONS.POLL_INTERVAL_MS);
    }
  }
}
