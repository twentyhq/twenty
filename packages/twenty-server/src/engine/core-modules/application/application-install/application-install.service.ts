import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { promises as fs } from 'fs';
import { isAbsolute, relative, resolve } from 'path';

import {
  type ApplicationBillingPrice,
  type ApplicationCapability,
  Manifest,
} from 'twenty-shared/application';
import { FileFolder, type IframeMediaPermission } from 'twenty-shared/types';
import {
  intersectIframeMediaPermissions,
  isDefined,
  isNonEmptyArray,
} from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { assertToolFrontComponentsUseApprovalCardOrThrow } from 'src/engine/core-modules/application/application-install/utils/assert-tool-front-components-use-approval-card.util';
import { buildApplicationFileList } from 'src/engine/core-modules/application/application-install/utils/build-application-file-list.util';
import { ApplicationRegistrationBillingService } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.service';
import { BillingSubscriptionUpdateService } from 'src/engine/core-modules/billing/services/billing-subscription-update.service';
import { type ApplicationBillingOperationAmount } from 'src/engine/core-modules/application/types/application-billing-operation-amount.type';
import { resolveAcceptedBillingOperationAmountsOnInstallCompleted } from 'src/engine/core-modules/application/utils/resolve-accepted-billing-operation-amounts-on-install-completed.util';
import { resolveAcceptedBillingPricesOnInstallCompleted } from 'src/engine/core-modules/application/utils/resolve-accepted-billing-prices-on-install-completed.util';
import { toApplicationCapabilities } from 'src/engine/core-modules/application/utils/to-application-capabilities.util';
import { toRequestedIframeMediaPermissionsOrThrow } from 'src/engine/core-modules/application/utils/to-requested-iframe-media-permissions-or-throw.util';
import { ApplicationManifestApplyService } from 'src/engine/core-modules/application/application-manifest/application-manifest-apply.service';
import { ApplicationSyncService } from 'src/engine/core-modules/application/application-manifest/application-sync.service';
import {
  ApplicationPackageFetcherService,
  type ResolvedPackage,
} from 'src/engine/core-modules/application/application-package/application-package-fetcher.service';
import { ApplicationVersionValidationService } from 'src/engine/core-modules/application/application-package/application-version-validation.service';
import {
  VERSION_PROGRESSION_REASON_TO_INSTALL_EXCEPTION_CODE,
  VERSION_REASON_TO_APPLICATION_EXCEPTION_CODE,
} from 'src/engine/core-modules/application/application-package/constants/version-reason-to-exception-code.constant';
import { ApplicationRegistrationVersionService } from 'src/engine/core-modules/application/application-registration-version/application-registration-version.service';
import { ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { isImageFilePath } from 'src/engine/core-modules/application/application-registration/utils/is-image-file-path.util';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationLookupService } from 'src/engine/core-modules/application/application-lookup/application-lookup.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import {
  APPLICATION_INSTALL_STEPS,
  type ApplicationInstallStep,
} from 'src/engine/core-modules/application/application-install/constants/application-install-steps.constant';
import { APPLICATION_LIFECYCLE_LOCK_OPTIONS } from 'src/engine/core-modules/application/application-install/constants/application-lifecycle-lock-options.constant';
import { type ApplicationLifecycleProgressReporter } from 'src/engine/core-modules/application/application-install/types/application-lifecycle-progress-reporter.type';
import { buildApplicationLifecycleLockKey } from 'src/engine/core-modules/application/application-install/utils/build-application-lifecycle-lock-key.util';
import { buildApplicationLifecycleLogEntry } from 'src/engine/core-modules/application/application-install/utils/build-application-lifecycle-log-entry.util';
import { createApplicationLifecycleProgressReporter } from 'src/engine/core-modules/application/application-install/utils/create-application-lifecycle-progress-reporter.util';
import { getApplicationErrorCode } from 'src/engine/core-modules/application/application-install/utils/get-application-error-code.util';
import { getManifestOAuthClientSecretVariableNames } from 'src/engine/core-modules/application/application-install/utils/get-manifest-oauth-client-secret-variable-names.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { EventLogEmitterService } from 'src/engine/core-modules/event-logs/emit/event-log-emitter.service';
import { APPLICATION_PERMISSIONS_PENDING_EVENT } from 'src/engine/core-modules/application/application-install/constants/application-permissions-pending-event.constant';
import { type ApplicationPermissionsPendingEvent } from 'src/engine/core-modules/application/application-install/types/application-permissions-pending-event.type';
import { WorkspaceEventEmitter } from 'src/engine/workspace-event-emitter/workspace-event-emitter';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { LogicFunctionExecutorService } from 'src/engine/core-modules/logic-function/logic-function-executor/logic-function-executor.service';
import { LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF } from 'src/engine/core-modules/logic-function/logic-function-trigger/constants/logic-function-queue-retry-backoff.constant';
import {
  ApplicationLifecycleHookJob,
  type ApplicationLifecycleHookJobData,
} from 'src/engine/core-modules/logic-function/logic-function-trigger/jobs/application-lifecycle-hook.job';
import {
  WARM_UP_LOGIC_FUNCTION_JOB_NAME,
  WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
  type WarmUpLogicFunctionJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-logic-function.job-constants';
import {
  WARM_UP_APPLICATION_JOB_NAME,
  type WarmUpApplicationJobData,
} from 'src/engine/core-modules/logic-function/logic-function-warm-up/jobs/warm-up-application.job-constants';
import { buildApplicationWarmUpJobOptions } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/build-application-warm-up-job-options.util';
import { buildLogicFunctionWarmUpJobs } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/build-logic-function-warm-up-jobs.util';
import { findLogicFunctionUniversalIdentifiersToWarmUp } from 'src/engine/core-modules/logic-function/logic-function-warm-up/utils/find-logic-function-universal-identifiers-to-warm-up.util';
import { InjectMessageQueue } from 'src/engine/core-modules/message-queue/decorators/message-queue.decorator';
import { type MessageQueueJobProgressContext } from 'src/engine/core-modules/message-queue/interfaces/message-queue-job.interface';
import { MessageQueue } from 'src/engine/core-modules/message-queue/message-queue.constants';
import { MessageQueueService } from 'src/engine/core-modules/message-queue/services/message-queue.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';
import { MetricsKeys } from 'src/engine/core-modules/metrics/types/metrics-keys.type';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { type WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';

@Injectable()
export class ApplicationInstallService {
  private readonly logger = new Logger(ApplicationInstallService.name);

  constructor(
    @InjectRepository(ApplicationRegistrationEntity)
    private readonly appRegistrationRepository: Repository<ApplicationRegistrationEntity>,
    private readonly applicationService: ApplicationService,
    private readonly applicationLookupService: ApplicationLookupService,
    private readonly applicationPackageFetcherService: ApplicationPackageFetcherService,
    private readonly applicationVersionValidationService: ApplicationVersionValidationService,
    private readonly applicationRegistrationVersionService: ApplicationRegistrationVersionService,
    private readonly applicationSyncService: ApplicationSyncService,
    private readonly applicationManifestApplyService: ApplicationManifestApplyService,
    private readonly fileStorageService: FileStorageService,
    private readonly logicFunctionExecutorService: LogicFunctionExecutorService,
    private readonly cacheLockService: CacheLockService,
    @InjectMessageQueue(MessageQueue.applicationLifecycleHookQueue)
    private readonly messageQueueService: MessageQueueService,
    @InjectMessageQueue(MessageQueue.lambdaManagementQueue)
    private readonly lambdaManagementQueueService: MessageQueueService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly metricsService: MetricsService,
    private readonly eventLogEmitterService: EventLogEmitterService,
    private readonly billingSubscriptionUpdateService: BillingSubscriptionUpdateService,
    private readonly applicationRegistrationBillingService: ApplicationRegistrationBillingService,
    private readonly workspaceEventEmitter: WorkspaceEventEmitter,
  ) {}

  async installApplication(params: {
    appRegistrationId: string;
    version?: string;
    workspaceId: string;
    skipWorkspaceCompatibilityCheck?: boolean;
    hasUserApprovedCapabilities?: boolean;
    updateProgress?: MessageQueueJobProgressContext['updateProgress'];
    shouldDeferActions?: boolean;
  }): Promise<boolean> {
    const appRegistration = await this.appRegistrationRepository.findOne({
      where: { id: params.appRegistrationId },
    });

    if (!appRegistration) {
      throw new ApplicationException(
        `Application registration with id ${params.appRegistrationId} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    if (
      appRegistration.sourceType === ApplicationRegistrationSourceType.LOCAL
    ) {
      this.logger.log(
        `Skipping install for LOCAL app ${appRegistration.universalIdentifier} (files synced by CLI watcher in dev mode)`,
      );

      return true;
    }

    if (
      appRegistration.sourceType ===
      ApplicationRegistrationSourceType.OAUTH_ONLY
    ) {
      this.logger.log(
        `Skipping install for OAUTH_ONLY app ${appRegistration.universalIdentifier} (OAuth-only clients have no code artifacts)`,
      );

      return true;
    }

    const progressReporter = createApplicationLifecycleProgressReporter({
      steps: APPLICATION_INSTALL_STEPS,
      updateProgress: params.updateProgress,
    });

    return this.cacheLockService.withLock(
      () =>
        this.doInstallApplication(
          appRegistration,
          {
            version: params.version,
            workspaceId: params.workspaceId,
            skipWorkspaceCompatibilityCheck:
              params.skipWorkspaceCompatibilityCheck,
            hasUserApprovedCapabilities: params.hasUserApprovedCapabilities,
            shouldDeferActions: params.shouldDeferActions,
          },
          progressReporter,
        ),
      buildApplicationLifecycleLockKey({
        workspaceId: params.workspaceId,
        universalIdentifier: appRegistration.universalIdentifier,
      }),
      APPLICATION_LIFECYCLE_LOCK_OPTIONS,
    );
  }

  private async doInstallApplication(
    preLockAppRegistration: ApplicationRegistrationEntity,
    params: {
      version?: string;
      workspaceId: string;
      skipWorkspaceCompatibilityCheck?: boolean;
      hasUserApprovedCapabilities?: boolean;
      shouldDeferActions?: boolean;
    },
    progressReporter: ApplicationLifecycleProgressReporter<ApplicationInstallStep>,
  ): Promise<boolean> {
    // Re-read inside the lock so a concurrent tarball upload cannot make us
    // resolve a stale package.
    const appRegistration = await this.appRegistrationRepository.findOne({
      where: { id: preLockAppRegistration.id },
    });

    if (!appRegistration) {
      throw new ApplicationException(
        `Application registration with id ${preLockAppRegistration.id} not found`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    const existingApplication =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier: appRegistration.universalIdentifier,
        workspaceId: params.workspaceId,
      });

    const isVersionUpgrade = isDefined(existingApplication?.version);

    const resolvedPackage = await this.resolvePackageOrRecordFailure({
      appRegistration,
      params,
      existingApplication,
      isVersionUpgrade,
    });

    if (!resolvedPackage) {
      return true;
    }

    await progressReporter.reportStepCompleted('RESOLVE_PACKAGE');

    try {
      return await this.runInstallWithMetrics({
        appRegistration,
        params,
        resolvedPackage,
        existingApplication,
        isVersionUpgrade,
        progressReporter,
      });
    } finally {
      await this.applicationPackageFetcherService.cleanupExtractedDir(
        resolvedPackage.cleanupDir,
      );
    }
  }

  private async resolvePackageOrRecordFailure({
    appRegistration,
    params,
    existingApplication,
    isVersionUpgrade,
  }: {
    appRegistration: ApplicationRegistrationEntity;
    params: { version?: string; workspaceId: string };
    existingApplication: ApplicationEntity | null;
    isVersionUpgrade: boolean;
  }): Promise<ResolvedPackage | null> {
    try {
      return await this.applicationPackageFetcherService.resolvePackage(
        appRegistration,
        { targetVersion: params.version },
      );
    } catch (error) {
      await this.eventLogEmitterService.recordApplicationPlatformEvents([
        buildApplicationLifecycleLogEntry({
          source: isVersionUpgrade ? 'UPGRADE' : 'INSTALL',
          workspaceId: params.workspaceId,
          applicationId: existingApplication?.id ?? '',
          applicationRegistrationId: appRegistration.id,
          version: params.version ?? '',
          previousVersion: existingApplication?.version ?? undefined,
          error,
        }),
      ]);

      throw error;
    }
  }

  private async runInstallWithMetrics({
    appRegistration,
    params,
    resolvedPackage,
    existingApplication,
    isVersionUpgrade,
    progressReporter,
  }: {
    appRegistration: ApplicationRegistrationEntity;
    params: {
      version?: string;
      workspaceId: string;
      skipWorkspaceCompatibilityCheck?: boolean;
      hasUserApprovedCapabilities?: boolean;
      shouldDeferActions?: boolean;
    };
    resolvedPackage: ResolvedPackage;
    existingApplication: ApplicationEntity | null;
    isVersionUpgrade: boolean;
    progressReporter: ApplicationLifecycleProgressReporter<ApplicationInstallStep>;
  }): Promise<boolean> {
    const attributes = {
      universal_identifier: appRegistration.universalIdentifier,
      app_name: resolvedPackage.manifest.application.displayName,
      source_type: appRegistration.sourceType,
      version: resolvedPackage.packageJson.version ?? 'unknown',
    };

    const previousVersion = existingApplication?.version ?? undefined;

    const lifecycleLogContext = {
      source: isVersionUpgrade ? 'UPGRADE' : 'INSTALL',
      workspaceId: params.workspaceId,
      applicationRegistrationId: appRegistration.id,
      version: resolvedPackage.packageJson.version ?? '',
      previousVersion,
    } as const;

    try {
      const application = await this.runInstall({
        appRegistration,
        params,
        resolvedPackage,
        existingApplication,
        progressReporter,
      });

      this.metricsService.incrementCounterBy({
        key: isVersionUpgrade
          ? MetricsKeys.AppUpgradeSucceeded
          : MetricsKeys.AppInstallSucceeded,
        amount: 1,
        attributes,
      });

      await this.eventLogEmitterService.recordApplicationPlatformEvents([
        buildApplicationLifecycleLogEntry({
          ...lifecycleLogContext,
          applicationId: application.id,
        }),
      ]);

      return true;
    } catch (error) {
      await this.eventLogEmitterService.recordApplicationPlatformEvents([
        buildApplicationLifecycleLogEntry({
          ...lifecycleLogContext,
          applicationId: existingApplication?.id ?? '',
          error,
        }),
      ]);

      // Unlisted apps (local dev, tarballs) fail for reasons outside our control
      // and would pollute platform health dashboards and the status page.
      if (appRegistration.isListed) {
        this.metricsService.incrementCounterBy({
          key: isVersionUpgrade
            ? MetricsKeys.AppUpgradeFailed
            : MetricsKeys.AppInstallFailed,
          amount: 1,
          attributes: {
            ...attributes,
            error_code: getApplicationErrorCode(error),
          },
        });
      }

      throw error;
    }
  }

  private async runInstall({
    appRegistration,
    params,
    resolvedPackage,
    existingApplication,
    progressReporter,
  }: {
    appRegistration: ApplicationRegistrationEntity;
    params: {
      version?: string;
      workspaceId: string;
      skipWorkspaceCompatibilityCheck?: boolean;
      hasUserApprovedCapabilities?: boolean;
      shouldDeferActions?: boolean;
    };
    resolvedPackage: ResolvedPackage;
    existingApplication: ApplicationEntity | null;
    progressReporter: ApplicationLifecycleProgressReporter<ApplicationInstallStep>;
  }): Promise<ApplicationEntity> {
    const universalIdentifier = appRegistration.universalIdentifier;

    if (params.skipWorkspaceCompatibilityCheck !== true) {
      const requiredServerVersion =
        resolvedPackage.packageJson.engines?.['twenty'];

      const versionValidation =
        await this.applicationVersionValidationService.validateWorkspaceCompatibility(
          {
            requiredServerVersion,
            workspaceId: params.workspaceId,
          },
        );

      if (!versionValidation.compatible) {
        throw new ApplicationException(
          versionValidation.message,
          VERSION_REASON_TO_APPLICATION_EXCEPTION_CODE[
            versionValidation.reason
          ],
        );
      }
    }

    assertToolFrontComponentsUseApprovalCardOrThrow({
      manifest: resolvedPackage.manifest,
    });

    const isVersionUpgrade = isDefined(existingApplication);

    const hasNeverCompletedInstall =
      isVersionUpgrade && !isDefined(existingApplication.version);

    const previousVersion = existingApplication?.version ?? undefined;

    const newVersion = resolvedPackage.packageJson.version;

    if (!isDefined(newVersion)) {
      throw new ApplicationException(
        `Package ${universalIdentifier} has no version`,
        ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
      );
    }

    const approvedCapabilities = toApplicationCapabilities(
      appRegistration.manifest?.application?.requestedCapabilities,
    );
    const grantedCapabilities = toApplicationCapabilities(
      resolvedPackage.manifest.application.requestedCapabilities,
    ).filter((capability) => approvedCapabilities.includes(capability));
    const grantedIframeMediaPermissions = intersectIframeMediaPermissions({
      permissions: toRequestedIframeMediaPermissionsOrThrow(
        resolvedPackage.manifest.application.requestedIframeMediaPermissions,
      ),
      allowedPermissions: toRequestedIframeMediaPermissionsOrThrow(
        appRegistration.manifest?.application?.requestedIframeMediaPermissions,
      ),
    });
    const shouldApplyApprovedCapabilities =
      params.hasUserApprovedCapabilities && isDefined(appRegistration.manifest);

    const application = await this.ensureApplicationExists({
      existingApplication,
      universalIdentifier,
      name: resolvedPackage.manifest.application.displayName,
      grantedCapabilities,
      grantedIframeMediaPermissions,
      workspaceId: params.workspaceId,
      applicationRegistrationId: appRegistration.id,
      sourceType: appRegistration.sourceType,
      autoUpgrade: appRegistration.isListed,
    });

    await progressReporter.reportStepCompleted('CREATE_APPLICATION');

    const incomingVersion = resolvedPackage.packageJson.version;

    // Rollback is scoped to the work after the application row exists: reaching
    // this catch means creation succeeded, so only an application that never
    // finished installing needs uninstalling.
    try {
      if (
        isVersionUpgrade &&
        isDefined(application.version) &&
        isDefined(incomingVersion)
      ) {
        const progression =
          this.applicationVersionValidationService.validateVersionProgression({
            incomingVersion,
            currentVersion: application.version,
            universalIdentifier,
            action: 'install',
          });

        if (!progression.allowed) {
          throw new ApplicationException(
            progression.message,
            VERSION_PROGRESSION_REASON_TO_INSTALL_EXCEPTION_CODE[
              progression.reason
            ],
          );
        }
      }

      if (
        appRegistration.sourceType === ApplicationRegistrationSourceType.NPM &&
        isDefined(resolvedPackage.registryTarballUrl)
      ) {
        await this.applicationRegistrationVersionService.ensureNpmVersion({
          applicationRegistrationId: appRegistration.id,
          version: newVersion,
          sourcePackage: appRegistration.sourcePackage,
          tarballUrl: resolvedPackage.registryTarballUrl,
          integrity: resolvedPackage.tarballIntegrity ?? null,
        });
      }

      if (isVersionUpgrade && shouldApplyApprovedCapabilities) {
        await this.applicationService.update(application.id, {
          grantedCapabilities,
          grantedIframeMediaPermissions,
          workspaceId: params.workspaceId,
        });
      }

      await this.writeFilesToStorage(
        resolvedPackage.extractedDir,
        resolvedPackage.manifest,
        universalIdentifier,
        params.workspaceId,
      );

      const logo =
        resolvedPackage.manifest.application.logo ??
        resolvedPackage.manifest.application.logoUrl ??
        null;

      const logoFileId = await this.importLogoFile({
        extractedDir: resolvedPackage.extractedDir,
        logo,
        applicationUniversalIdentifier: universalIdentifier,
        workspaceId: params.workspaceId,
      });

      if (application.logo !== logo || application.logoFileId !== logoFileId) {
        await this.applicationService.update(application.id, {
          logo,
          logoFileId,
          workspaceId: params.workspaceId,
        });
      }

      await progressReporter.reportStepCompleted('WRITE_FILES');

      await this.runPreInstallHook({
        manifest: resolvedPackage.manifest,
        workspaceId: params.workspaceId,
        applicationRegistrationId: appRegistration.id,
        previousVersion,
        newVersion,
        isVersionUpgrade,
        universalIdentifier,
      });

      await progressReporter.reportStepCompleted('PRE_INSTALL_HOOK');

      const { workspaceMigration, hasPendingPermissions } =
        await this.applicationManifestApplyService.applyManifestToWorkspace({
          workspaceId: params.workspaceId,
          manifest: resolvedPackage.manifest,
          applicationRegistrationId: appRegistration.id,
          application,
          forceSdkClientGeneration: true,
          persistVersion: false,
          shouldDeferActions: params.shouldDeferActions,
        });

      await progressReporter.reportStepCompleted('APPLY_MANIFEST');

      const isPostInstallHookSynchronous =
        resolvedPackage.manifest.application.postInstallLogicFunction
          ?.shouldRunSynchronously === true;

      const installCompletion = {
        applicationId: application.id,
        universalIdentifier: application.universalIdentifier,
        version: newVersion,
        acceptedBillingPrices: resolveAcceptedBillingPricesOnInstallCompleted({
          previousVersion,
          billingPrices:
            await this.applicationRegistrationBillingService.resolveBillingPrices(
              {
                registration: appRegistration,
                manifestBillingPrices:
                  resolvedPackage.manifest.application.billing?.prices,
              },
            ),
        }),
        acceptedBillingOperationAmounts:
          resolveAcceptedBillingOperationAmountsOnInstallCompleted({
            // A development application only mirrors its registration: no workspace accepted its amounts
            acceptedBillingOperationAmounts:
              application.sourceType === ApplicationRegistrationSourceType.LOCAL
                ? null
                : application.acceptedBillingOperationAmounts,
            registrationBillingOperationAmounts:
              await this.applicationRegistrationBillingService.resolveBillingOperationAmounts(
                appRegistration,
              ),
            declaredOperations:
              resolvedPackage.manifest.application.billing?.operations ?? {},
          }),
        workspaceId: params.workspaceId,
      };

      if (!isPostInstallHookSynchronous) {
        await this.markInstallCompleted(installCompletion);
      }

      await this.runPostInstallHook({
        manifest: resolvedPackage.manifest,
        workspaceId: params.workspaceId,
        previousVersion,
        newVersion,
        isVersionUpgrade,
        hasPendingPermissions,
        applicationUniversalIdentifier: application.universalIdentifier,
      });

      if (isPostInstallHookSynchronous) {
        await this.markInstallCompleted(installCompletion);
      }

      await progressReporter.reportStepCompleted('POST_INSTALL_HOOK');

      await this.applicationManifestApplyService.refreshRegistrationFromManifest(
        {
          applicationRegistrationId: appRegistration.id,
          manifest: resolvedPackage.manifest,
          latestAvailableVersion: newVersion,
          preventVersionDowngrade: true,
        },
      );

      await this.enqueueWarmUp({ application, workspaceMigration });

      await progressReporter.reportStepCompleted('FINALIZE');

      if (hasPendingPermissions) {
        this.workspaceEventEmitter.emitCustomBatchEvent<ApplicationPermissionsPendingEvent>(
          APPLICATION_PERMISSIONS_PENDING_EVENT,
          [{ applicationId: application.id, version: newVersion }],
          params.workspaceId,
        );
      }

      this.logger.log(
        `Successfully installed app ${universalIdentifier} v${resolvedPackage.packageJson.version ?? 'unknown'}`,
      );

      return application;
    } catch (error) {
      this.logger.error(
        `Failed to install app ${appRegistration.universalIdentifier}: ${error}`,
      );

      if (!isVersionUpgrade || hasNeverCompletedInstall) {
        // Rollback of a failed fresh install: the app never finished
        // installing, so the uninstall hook must not run.
        await this.applicationSyncService.uninstallApplication({
          applicationUniversalIdentifier: universalIdentifier,
          workspaceId: params.workspaceId,
          shouldRunUninstallHook: false,
        });
      }

      throw error;
    }
  }

  private async runPreInstallHook(params: {
    manifest: Manifest;
    workspaceId: string;
    applicationRegistrationId?: string;
    previousVersion?: string;
    newVersion: string;
    isVersionUpgrade: boolean;
    universalIdentifier: string;
  }): Promise<void> {
    const {
      manifest,
      workspaceId,
      applicationRegistrationId,
      previousVersion,
      newVersion,
      isVersionUpgrade,
      universalIdentifier,
    } = params;

    if (!isDefined(manifest.application.preInstallLogicFunction)) {
      return;
    }

    await this.applicationSyncService.preInstallSynchronizeFromManifest({
      workspaceId: params.workspaceId,
      manifest,
      applicationRegistrationId,
    });

    const {
      universalIdentifier: preInstallLogicFunctionUniversalIdentifier,
      shouldRunOnVersionUpgrade,
    } = manifest.application.preInstallLogicFunction;

    if (isVersionUpgrade && !shouldRunOnVersionUpgrade) {
      this.logger.log(
        `Skipping pre-install hook for app ${universalIdentifier}: version upgrade and shouldRunOnVersionUpgrade is false`,
      );

      return;
    }

    const { flatLogicFunctionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
      ]);

    const flatLogicFunction =
      flatLogicFunctionMaps.byUniversalIdentifier[
        preInstallLogicFunctionUniversalIdentifier
      ];

    // preInstallSynchronizeFromManifest should have registered this function
    // moments ago — a miss here means the pared-down sync did not persist the
    // entry, which is a real failure and should abort the install.
    if (!isDefined(flatLogicFunction)) {
      throw new ApplicationException(
        `Pre-install logic function "${preInstallLogicFunctionUniversalIdentifier}" not found for application "${universalIdentifier}" after pre-install sync. The pared-down sync did not register the function as expected.`,
        ApplicationExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    const payload = { previousVersion, newVersion };

    this.logger.log(
      `Executing pre-install hook for app ${universalIdentifier} with payload:`,
      JSON.stringify(payload),
    );

    const result = await this.logicFunctionExecutorService.execute({
      logicFunctionId: flatLogicFunction.id,
      workspaceId,
      payload,
      authContext: buildSystemAuthContext(workspaceId),
      // This version's connection providers are not synced yet when its pre-install hook runs.
      withheldServerVariableNames:
        getManifestOAuthClientSecretVariableNames(manifest),
      // The shared Lambda cannot be built yet: this version's bundles are stored, but not in the metadata.
      shouldUseDedicatedExecutor: true,
    });

    if (!isDefined(result)) {
      this.logger.log('Pre-install hook executed successfully');
    }

    if (result.error) {
      throw new ApplicationException(
        result.error.errorMessage,
        ApplicationExceptionCode.PRE_INSTALL_ERROR,
      );
    }
  }

  private async enqueueWarmUp({
    application: {
      id: applicationId,
      universalIdentifier: applicationUniversalIdentifier,
      workspaceId,
    },
    workspaceMigration,
  }: {
    application: Pick<
      ApplicationEntity,
      'id' | 'universalIdentifier' | 'workspaceId'
    >;
    workspaceMigration: WorkspaceMigration;
  }): Promise<void> {
    try {
      // Whatever changed, even only the SDK client, one job brings the application's Lambda up to date.
      if (
        await this.logicFunctionExecutorService.isApplicationExecutorEnabled(
          workspaceId,
        )
      ) {
        await this.lambdaManagementQueueService.add<WarmUpApplicationJobData>(
          WARM_UP_APPLICATION_JOB_NAME,
          { workspaceId, applicationId },
          buildApplicationWarmUpJobOptions({
            workspaceId,
            applicationId,
            applicationUniversalIdentifier,
          }),
        );

        return;
      }

      const logicFunctionUniversalIdentifiers =
        findLogicFunctionUniversalIdentifiersToWarmUp(workspaceMigration);

      if (logicFunctionUniversalIdentifiers.length === 0) {
        return;
      }

      await this.lambdaManagementQueueService.bulkAdd<WarmUpLogicFunctionJobData>(
        WARM_UP_LOGIC_FUNCTION_JOB_NAME,
        buildLogicFunctionWarmUpJobs({
          workspaceId,
          applicationId,
          applicationUniversalIdentifier,
          logicFunctionUniversalIdentifiers,
        }),
        WARM_UP_LOGIC_FUNCTION_JOB_OPTIONS,
      );
    } catch (error) {
      this.logger.error(
        `Failed to enqueue warm-up for application ${applicationId} in workspace ${workspaceId}: ` +
          `${error instanceof Error ? error.message : String(error)}`,
        error instanceof Error ? error.stack : undefined,
      );
    }
  }

  private async markInstallCompleted({
    applicationId,
    universalIdentifier,
    version,
    acceptedBillingPrices,
    acceptedBillingOperationAmounts,
    workspaceId,
  }: {
    applicationId: string;
    universalIdentifier: string;
    version: string;
    acceptedBillingPrices: ApplicationBillingPrice[] | undefined;
    acceptedBillingOperationAmounts:
      | Record<string, ApplicationBillingOperationAmount>
      | undefined;
    workspaceId: string;
  }): Promise<void> {
    await this.applicationService.update(applicationId, {
      version,
      ...(isDefined(acceptedBillingPrices) ? { acceptedBillingPrices } : {}),
      ...(isDefined(acceptedBillingOperationAmounts)
        ? { acceptedBillingOperationAmounts }
        : {}),
      workspaceId,
    });

    if (isNonEmptyArray(acceptedBillingPrices)) {
      const { isPaymentDeclined } =
        await this.billingSubscriptionUpdateService.chargeApplications({
          workspaceId,
        });

      if (isPaymentDeclined) {
        throw new ApplicationException(
          `Charge declined for application ${universalIdentifier} in workspace ${workspaceId}`,
          ApplicationExceptionCode.APPLICATION_CHARGE_DECLINED,
        );
      }
    }

    this.applicationService.emitInstallationChanged({
      universalIdentifier,
      workspaceId,
    });
  }

  private async runPostInstallHook(params: {
    manifest: Manifest;
    workspaceId: string;
    previousVersion?: string;
    newVersion: string;
    isVersionUpgrade: boolean;
    hasPendingPermissions: boolean;
    applicationUniversalIdentifier: string;
  }): Promise<void> {
    const {
      manifest,
      workspaceId,
      previousVersion,
      newVersion,
      isVersionUpgrade,
      hasPendingPermissions,
      applicationUniversalIdentifier,
    } = params;

    if (!isDefined(manifest.application.postInstallLogicFunction)) {
      return;
    }

    const {
      universalIdentifier: postInstallLogicFunctionUniversalIdentifier,
      shouldRunOnVersionUpgrade,
      shouldRunSynchronously,
    } = manifest.application.postInstallLogicFunction;

    if (isVersionUpgrade && !shouldRunOnVersionUpgrade) {
      this.logger.log(
        `Skipping post-install hook for app ${applicationUniversalIdentifier}: version upgrade and shouldRunOnVersionUpgrade is false`,
      );

      return;
    }

    const { flatLogicFunctionMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatLogicFunctionMaps',
      ]);

    const flatLogicFunction =
      flatLogicFunctionMaps.byUniversalIdentifier[
        postInstallLogicFunctionUniversalIdentifier
      ];

    if (!isDefined(flatLogicFunction)) {
      throw new ApplicationException(
        `Post-install logic function "${postInstallLogicFunctionUniversalIdentifier}" not found for application "${applicationUniversalIdentifier}" after sync. Manifest may reference a stale identifier.`,
        ApplicationExceptionCode.ENTITY_NOT_FOUND,
      );
    }

    const payload = { previousVersion, newVersion, hasPendingPermissions };

    this.logger.log(
      `Enqueuing post-install hook for app ${applicationUniversalIdentifier} with payload:`,
      JSON.stringify(payload),
    );

    if (!shouldRunSynchronously) {
      await this.messageQueueService.add<ApplicationLifecycleHookJobData>(
        ApplicationLifecycleHookJob.name,
        {
          logicFunctionId: flatLogicFunction.id,
          workspaceId,
          payload,
        },
        {
          workspaceId,
          applicationUniversalIdentifier,
          retryLimit: 3,
          backoff: LOGIC_FUNCTION_QUEUE_RETRY_BACKOFF,
        },
      );

      return;
    }

    const result = await this.logicFunctionExecutorService.execute({
      logicFunctionId: flatLogicFunction.id,
      workspaceId,
      payload,
      authContext: buildSystemAuthContext(workspaceId),
    });

    if (!isDefined(result)) {
      this.logger.log('Post-install hook executed successfully');
    }

    if (result.error) {
      throw new ApplicationException(
        result.error.errorMessage,
        ApplicationExceptionCode.POST_INSTALL_ERROR,
      );
    }
  }

  private resolveWithinDirOrThrow(
    extractedDir: string,
    relativePath: string,
  ): string {
    const absolutePath = resolve(extractedDir, relativePath);
    const relativeToDir = relative(extractedDir, absolutePath);

    if (relativeToDir.startsWith('..') || isAbsolute(relativeToDir)) {
      throw new ApplicationException(
        `Path traversal detected for file: ${relativePath}`,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    return absolutePath;
  }

  private async writeFilesToStorage(
    extractedDir: string,
    manifest: Manifest,
    applicationUniversalIdentifier: string,
    workspaceId: string,
  ): Promise<void> {
    const filesToWrite = buildApplicationFileList(manifest);

    for (const {
      relativePath,
      resourcePath,
      fileFolder,
      isRequired,
    } of filesToWrite) {
      const absolutePath = this.resolveWithinDirOrThrow(
        extractedDir,
        relativePath,
      );

      let content: Buffer;

      try {
        content = await fs.readFile(absolutePath);
      } catch (error) {
        if (!isRequired && (error as NodeJS.ErrnoException).code === 'ENOENT') {
          this.logger.warn(
            `Optional file not found in package: ${relativePath}; skipping for backward compatibility`,
          );

          continue;
        }

        throw new ApplicationException(
          `File not found in package: ${relativePath}`,
          ApplicationExceptionCode.PACKAGE_RESOLUTION_FAILED,
        );
      }

      await this.fileStorageService.writeFile({
        sourceFile: content,
        fileFolder,
        applicationUniversalIdentifier,
        workspaceId,
        resourcePath: resourcePath ?? relativePath,
        settings: { isTemporaryFile: false, toDelete: false },
      });
    }
  }

  private async importLogoFile({
    extractedDir,
    logo,
    applicationUniversalIdentifier,
    workspaceId,
  }: {
    extractedDir: string;
    logo: string | null;
    applicationUniversalIdentifier: string;
    workspaceId: string;
  }): Promise<string | null> {
    if (
      !isDefined(logo) ||
      logo.startsWith('http://') ||
      logo.startsWith('https://')
    ) {
      return null;
    }

    if (!isImageFilePath(logo)) {
      this.logger.warn(
        `Logo "${logo}" is not a supported image type; skipping logo import for ${applicationUniversalIdentifier}`,
      );

      return null;
    }

    const absolutePath = this.resolveWithinDirOrThrow(extractedDir, logo);

    let content: Buffer;

    try {
      content = await fs.readFile(absolutePath);
    } catch {
      this.logger.warn(
        `Logo "${logo}" declared in manifest but not found in package for ${applicationUniversalIdentifier}; skipping logo import`,
      );

      return null;
    }

    const file = await this.fileStorageService.writeFile({
      sourceFile: content,
      fileFolder: FileFolder.PublicAsset,
      applicationUniversalIdentifier,
      workspaceId,
      resourcePath: logo,
      settings: { isTemporaryFile: false, toDelete: false },
    });

    return file.id;
  }

  private async ensureApplicationExists({
    existingApplication,
    universalIdentifier,
    name,
    grantedCapabilities,
    grantedIframeMediaPermissions,
    workspaceId,
    applicationRegistrationId,
    sourceType,
    autoUpgrade,
  }: {
    existingApplication: ApplicationEntity | null;
    universalIdentifier: string;
    name: string;
    grantedCapabilities: ApplicationCapability[];
    grantedIframeMediaPermissions: IframeMediaPermission[];
    workspaceId: string;
    applicationRegistrationId: string;
    sourceType: ApplicationRegistrationSourceType;
    autoUpgrade: boolean;
  }): Promise<ApplicationEntity> {
    if (isDefined(existingApplication)) {
      return existingApplication;
    }

    return await this.applicationService.create({
      universalIdentifier,
      name,
      grantedCapabilities,
      grantedIframeMediaPermissions,
      sourcePath: universalIdentifier,
      sourceType,
      applicationRegistrationId,
      autoUpgrade,
      workspaceId,
    });
  }
}
