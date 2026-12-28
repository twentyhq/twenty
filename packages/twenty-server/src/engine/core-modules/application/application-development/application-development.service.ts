import { Injectable, Logger } from '@nestjs/common';

import fastDeepEqual from 'fast-deep-equal';
import { type BillableOperations } from 'twenty-shared/application';
import { type SyncAction } from 'twenty-shared/metadata';
import { FileFolder } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import {
  ALLOWED_APPLICATION_FILE_FOLDERS,
  APP_DEV_RATE_LIMIT_MAX,
  APP_DEV_RATE_LIMIT_WINDOW_MS,
} from 'src/engine/core-modules/application/application-development/constants/application-development.constants';
import { type ApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/application.input';
import { type DevelopmentApplicationDTO } from 'src/engine/core-modules/application/application-development/dtos/development-application.dto';
import { type FindInstalledApplicationChangesInput } from 'src/engine/core-modules/application/application-development/dtos/find-installed-application-changes.input';
import { type InstalledApplicationChangeDTO } from 'src/engine/core-modules/application/application-development/dtos/installed-application-change.dto';
import { type WorkspaceMigrationDTO } from 'src/engine/core-modules/application/application-development/dtos/workspace-migration.dto';
import { ApplicationManifestApplyService } from 'src/engine/core-modules/application/application-manifest/application-manifest-apply.service';
import { fromWorkspaceMigrationActionsToSingleEntityActions } from 'src/engine/core-modules/application/application-development/utils/from-workspace-migration-actions-to-single-entity-actions.util';
import { isStoredDataDeletion } from 'src/engine/core-modules/application/application-development/utils/is-stored-data-deletion.util';
import { annotateCascadedDeletions } from 'src/engine/core-modules/application/application-manifest/utils/annotate-cascaded-deletions.util';
import { ApplicationSyncService } from 'src/engine/core-modules/application/application-manifest/application-sync.service';
import { ApplicationManifestExportService } from 'src/engine/core-modules/application/application-manifest/services/application-manifest-export.service';
import { InstalledApplicationsService } from 'src/engine/core-modules/application/application-manifest/services/installed-applications.service';
import { type ApplicationExport } from 'src/engine/core-modules/application/application-manifest/types/application-export.type';
import { ApplicationVersionValidationService } from 'src/engine/core-modules/application/application-package/application-version-validation.service';
import { VERSION_REASON_TO_APPLICATION_EXCEPTION_CODE } from 'src/engine/core-modules/application/application-package/constants/version-reason-to-exception-code.constant';
import { ApplicationRegistrationBillingService } from 'src/engine/core-modules/application/application-registration-billing/application-registration-billing.service';
import { ApplicationRegistrationAssetService } from 'src/engine/core-modules/application/application-registration/application-registration-asset.service';
import { ApplicationRegistrationLookupService } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.service';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationLookupService } from 'src/engine/core-modules/application/application-lookup/application-lookup.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { resolveAcceptedBillingOperationAmountsOnInstallCompleted } from 'src/engine/core-modules/application/utils/resolve-accepted-billing-operation-amounts-on-install-completed.util';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { LogicFunctionWarmUpService } from 'src/engine/core-modules/logic-function/logic-function-warm-up/logic-function-warm-up.service';
import { ThrottlerService } from 'src/engine/core-modules/throttler/throttler.service';
import { FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { validateFilePath } from 'src/engine/core-modules/file-storage/utils/validate-file-path.util';
import { type FileDTO } from 'src/engine/core-modules/file/dtos/file.dto';
import { streamToBuffer } from 'src/utils/stream-to-buffer';

const APP_SYNC_LOCK_OPTIONS = { ttl: 60_000, ms: 500, maxRetries: 120 };

@Injectable()
export class ApplicationDevelopmentService {
  private readonly logger = new Logger(ApplicationDevelopmentService.name);

  constructor(
    private readonly applicationService: ApplicationService,
    private readonly applicationLookupService: ApplicationLookupService,
    private readonly applicationSyncService: ApplicationSyncService,
    private readonly applicationManifestApplyService: ApplicationManifestApplyService,
    private readonly applicationManifestExportService: ApplicationManifestExportService,
    private readonly applicationRegistrationLookupService: ApplicationRegistrationLookupService,
    private readonly applicationRegistrationAssetService: ApplicationRegistrationAssetService,
    private readonly applicationRegistrationBillingService: ApplicationRegistrationBillingService,
    private readonly applicationVersionValidationService: ApplicationVersionValidationService,
    private readonly fileStorageService: FileStorageService,
    private readonly throttlerService: ThrottlerService,
    private readonly cacheLockService: CacheLockService,
    private readonly logicFunctionWarmUpService: LogicFunctionWarmUpService,
    private readonly installedApplicationsService: InstalledApplicationsService,
  ) {}

  async createDevelopmentApplication({
    universalIdentifier,
    name,
    workspaceId,
  }: {
    universalIdentifier: string;
    name: string;
    workspaceId: string;
  }): Promise<DevelopmentApplicationDTO> {
    await this.throttlePerApplication(universalIdentifier, workspaceId);

    const applicationRegistration =
      await this.applicationRegistrationLookupService.findOneOwnedByWorkspaceOrThrow(
        {
          universalIdentifier,
          workspaceId,
        },
      );

    const existing =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier,
        workspaceId,
      });

    if (existing) {
      return {
        id: existing.id,
        universalIdentifier: existing.universalIdentifier,
      };
    }

    const application = await this.applicationService.create({
      universalIdentifier,
      name,
      sourcePath: universalIdentifier,
      sourceType: ApplicationRegistrationSourceType.LOCAL,
      applicationRegistrationId: applicationRegistration.id,
      workspaceId,
    });

    return {
      id: application.id,
      universalIdentifier: application.universalIdentifier,
    };
  }

  async exportApplication({
    universalIdentifier,
    workspaceId,
    shouldIncludeDependencies,
    shouldIncludeSourceFiles,
    shouldIncludeSourceDependencies,
    shouldIncludeLogicFunctionSources,
    shouldIncludePublicAssets,
  }: {
    universalIdentifier: string;
    workspaceId: string;
    shouldIncludeDependencies?: boolean;
    shouldIncludeSourceFiles?: boolean;
    shouldIncludeSourceDependencies?: boolean;
    shouldIncludeLogicFunctionSources?: boolean;
    shouldIncludePublicAssets?: boolean;
  }): Promise<ApplicationExport> {
    return this.applicationManifestExportService.exportApplication({
      workspaceId,
      applicationUniversalIdentifier: universalIdentifier,
      shouldIncludeDependencies,
      shouldIncludeSourceFiles,
      shouldIncludeSourceDependencies,
      shouldIncludeLogicFunctionSources,
      shouldIncludePublicAssets,
    });
  }

  async syncApplication({
    manifest,
    dryRun,
    inferDeletionFromMissingEntities,
    workspaceId,
    workspaceCustomApplicationId,
  }: {
    manifest: ApplicationInput['manifest'];
    dryRun?: boolean;
    inferDeletionFromMissingEntities?: boolean | null;
    workspaceId: string;
    workspaceCustomApplicationId: string;
  }): Promise<WorkspaceMigrationDTO> {
    const shouldInferDeletionFromMissingEntities =
      await this.validateSyncAndResolveDeletionInferenceOrThrow({
        manifest,
        inferDeletionFromMissingEntities,
        workspaceId,
        workspaceCustomApplicationId,
      });

    if (dryRun) {
      return this.planManifestSync(
        manifest,
        workspaceId,
        shouldInferDeletionFromMissingEntities,
      );
    }

    return this.withApplicationSyncLock(workspaceId, () =>
      this.applyManifestSync(
        manifest,
        workspaceId,
        shouldInferDeletionFromMissingEntities,
      ),
    );
  }

  async syncApplicationWithApprovedDeletions({
    manifest,
    inferDeletionFromMissingEntities,
    workspaceId,
    approvedUniversalIdentifiers,
  }: {
    manifest: ApplicationInput['manifest'];
    inferDeletionFromMissingEntities: boolean;
    workspaceId: string;
    approvedUniversalIdentifiers: ReadonlySet<string>;
  }): Promise<{
    appliedActions: SyncAction[];
    unapprovedActions: SyncAction[];
  }> {
    return this.withApplicationSyncLock(workspaceId, async () => {
      const { actions: plannedActions } = await this.planManifestSync(
        manifest,
        workspaceId,
        inferDeletionFromMissingEntities,
      );
      const unapprovedActions = plannedActions.filter(
        (action) =>
          isStoredDataDeletion(action) &&
          !approvedUniversalIdentifiers.has(action.universalIdentifier),
      );

      if (isNonEmptyArray(unapprovedActions)) {
        return { appliedActions: [], unapprovedActions };
      }

      const { actions: appliedActions } = await this.applyManifestSync(
        manifest,
        workspaceId,
        inferDeletionFromMissingEntities,
      );

      return { appliedActions, unapprovedActions: [] };
    });
  }

  async validateSyncAndResolveDeletionInferenceOrThrow({
    manifest,
    inferDeletionFromMissingEntities,
    workspaceId,
    workspaceCustomApplicationId,
  }: {
    manifest: ApplicationInput['manifest'];
    inferDeletionFromMissingEntities?: boolean | null;
    workspaceId: string;
    workspaceCustomApplicationId: string;
  }): Promise<boolean> {
    await this.throttlePerApplication(
      manifest.application.universalIdentifier,
      workspaceId,
    );

    const versionValidation =
      await this.applicationVersionValidationService.validateWorkspaceCompatibility(
        {
          requiredServerVersion:
            manifest.application.requiredServerVersionRange ?? undefined,
          workspaceId,
        },
      );

    if (!versionValidation.compatible) {
      throw new ApplicationException(
        versionValidation.message,
        VERSION_REASON_TO_APPLICATION_EXCEPTION_CODE[versionValidation.reason],
      );
    }

    await this.applicationRegistrationLookupService.findOneOwnedByWorkspaceOrThrow(
      {
        universalIdentifier: manifest.application.universalIdentifier,
        workspaceId,
      },
    );

    return this.resolveDeletionInference({
      applicationUniversalIdentifier: manifest.application.universalIdentifier,
      inferDeletionFromMissingEntities,
      workspaceId,
      workspaceCustomApplicationId,
    });
  }

  async findInstalledApplicationChanges({
    universalIdentifier,
    installedApplications,
    inferDeletionFromMissingEntities,
    manifest,
    workspaceId,
    workspaceCustomApplicationId,
  }: FindInstalledApplicationChangesInput & {
    workspaceId: string;
    workspaceCustomApplicationId: string;
  }): Promise<InstalledApplicationChangeDTO[]> {
    await this.throttlePerApplication(universalIdentifier, workspaceId);

    return this.installedApplicationsService.findChangesOrThrow({
      workspaceId,
      applicationUniversalIdentifier: universalIdentifier,
      installedApplications,
      manifest,
      shouldUninstallUndeclaredApplications:
        await this.resolveDeletionInference({
          applicationUniversalIdentifier: universalIdentifier,
          inferDeletionFromMissingEntities,
          workspaceId,
          workspaceCustomApplicationId,
        }),
    });
  }

  async uploadApplicationFile({
    workspaceId,
    applicationUniversalIdentifier,
    fileFolder,
    filePath,
    getFileBuffer,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    fileFolder: FileFolder;
    filePath: string;
    // Lazy so rejected or rate-limited uploads are not buffered into memory.
    getFileBuffer: () => Promise<Buffer>;
  }): Promise<FileDTO> {
    await this.throttlePerApplication(
      applicationUniversalIdentifier,
      workspaceId,
    );

    if (!ALLOWED_APPLICATION_FILE_FOLDERS.includes(fileFolder)) {
      throw new ApplicationException(
        `Invalid fileFolder for application file upload. Allowed values: ${ALLOWED_APPLICATION_FILE_FOLDERS.join(', ')}`,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const pathValidationResult = validateFilePath({
      resourcePath: filePath,
      fileFolder,
    });

    if (!pathValidationResult.isValid) {
      throw new ApplicationException(
        pathValidationResult.error,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const application =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier: applicationUniversalIdentifier,
        workspaceId,
      });

    if (!isDefined(application)) {
      throw new ApplicationException(
        'Application not found in workspace.',
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    return await this.fileStorageService.writeFile({
      sourceFile: await getFileBuffer(),
      fileFolder,
      applicationUniversalIdentifier,
      workspaceId,
      resourcePath: filePath,
      settings: { isTemporaryFile: false, toDelete: false },
    });
  }

  private withApplicationSyncLock<TResult>(
    workspaceId: string,
    run: () => Promise<TResult>,
  ): Promise<TResult> {
    return this.cacheLockService.withLock(
      run,
      `app-sync:${workspaceId}`,
      APP_SYNC_LOCK_OPTIONS,
    );
  }

  private async planManifestSync(
    manifest: ApplicationInput['manifest'],
    workspaceId: string,
    inferDeletionFromMissingEntities: boolean,
  ): Promise<WorkspaceMigrationDTO> {
    const { workspaceMigration, cascadeDeletionParentByUniversalIdentifier } =
      await this.applicationSyncService.synchronizeFromManifest({
        workspaceId,
        manifest,
        dryRun: true,
        inferDeletionFromMissingEntities,
      });

    return {
      applicationUniversalIdentifier:
        workspaceMigration.applicationUniversalIdentifier,
      actions: annotateCascadedDeletions({
        actions: fromWorkspaceMigrationActionsToSingleEntityActions(
          workspaceMigration.actions,
        ),
        cascadeDeletionParentByUniversalIdentifier,
      }),
    };
  }

  private async applyManifestSync(
    manifest: ApplicationInput['manifest'],
    workspaceId: string,
    inferDeletionFromMissingEntities: boolean,
  ): Promise<WorkspaceMigrationDTO> {
    const applicationRegistration =
      await this.applicationRegistrationLookupService.findOneOwnedByWorkspaceOrThrow(
        {
          universalIdentifier: manifest.application.universalIdentifier,
          workspaceId,
        },
      );

    const application =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier: manifest.application.universalIdentifier,
        workspaceId,
      });

    if (!isDefined(application)) {
      throw new ApplicationException(
        `Application "${manifest.application.universalIdentifier}" not found in workspace "${workspaceId}". Run createDevelopmentApplication first.`,
        ApplicationExceptionCode.APPLICATION_NOT_FOUND,
      );
    }

    const { workspaceMigration, cascadeDeletionParentByUniversalIdentifier } =
      await this.applicationManifestApplyService.applyManifestToWorkspace({
        workspaceId,
        manifest,
        applicationRegistrationId: applicationRegistration.id,
        application,
        inferDeletionFromMissingEntities,
      });

    if (application.sourceType === ApplicationRegistrationSourceType.LOCAL) {
      await this.syncDevelopmentBillingOperationAmounts({
        application,
        applicationRegistration,
        declaredOperations: manifest.application.billing?.operations ?? {},
        workspaceId,
      });
    }

    await this.syncRegistrationMetadata(
      applicationRegistration.id,
      manifest,
      workspaceId,
    );

    await this.logicFunctionWarmUpService.enqueueForWorkspaceMigration({
      workspaceId,
      applicationId: application.id,
      applicationUniversalIdentifier: application.universalIdentifier,
      workspaceMigration,
    });

    return {
      applicationUniversalIdentifier:
        workspaceMigration.applicationUniversalIdentifier,
      actions: annotateCascadedDeletions({
        actions: fromWorkspaceMigrationActionsToSingleEntityActions(
          workspaceMigration.actions,
        ),
        cascadeDeletionParentByUniversalIdentifier,
      }),
    };
  }

  // No install freezes the amounts of a development application: it follows its registration
  private async syncDevelopmentBillingOperationAmounts({
    application,
    applicationRegistration,
    declaredOperations,
    workspaceId,
  }: {
    application: Pick<
      ApplicationEntity,
      'id' | 'acceptedBillingOperationAmounts'
    >;
    applicationRegistration: Pick<
      ApplicationRegistrationEntity,
      'billingOperationAmounts' | 'ownerWorkspaceId'
    >;
    declaredOperations: BillableOperations;
    workspaceId: string;
  }): Promise<void> {
    const acceptedBillingOperationAmounts =
      resolveAcceptedBillingOperationAmountsOnInstallCompleted({
        acceptedBillingOperationAmounts: null,
        registrationBillingOperationAmounts:
          this.applicationRegistrationBillingService.resolveBillingOperationAmounts(
            applicationRegistration,
          ),
        declaredOperations,
      }) ?? null;

    if (
      fastDeepEqual(
        acceptedBillingOperationAmounts,
        application.acceptedBillingOperationAmounts,
      )
    ) {
      return;
    }

    await this.applicationService.update(application.id, {
      acceptedBillingOperationAmounts,
      workspaceId,
    });
  }

  // Pull cannot export everything the workspace custom application owns yet,
  // so applying a pulled project must only delete what is missing on request.
  private async resolveDeletionInference({
    applicationUniversalIdentifier,
    inferDeletionFromMissingEntities,
    workspaceId,
    workspaceCustomApplicationId,
  }: {
    applicationUniversalIdentifier: string;
    inferDeletionFromMissingEntities?: boolean | null;
    workspaceId: string;
    workspaceCustomApplicationId: string;
  }): Promise<boolean> {
    if (isDefined(inferDeletionFromMissingEntities)) {
      return inferDeletionFromMissingEntities;
    }

    const application =
      await this.applicationLookupService.findByUniversalIdentifier({
        universalIdentifier: applicationUniversalIdentifier,
        workspaceId,
      });

    return application?.id !== workspaceCustomApplicationId;
  }

  private async throttlePerApplication(
    applicationIdentifier: string,
    workspaceId: string,
  ): Promise<void> {
    await this.throttlerService.tokenBucketThrottleOrThrow(
      `app-dev:${workspaceId}:${applicationIdentifier}`,
      1,
      APP_DEV_RATE_LIMIT_MAX,
      APP_DEV_RATE_LIMIT_WINDOW_MS,
    );
  }

  private async syncRegistrationMetadata(
    applicationRegistrationId: string,
    manifest: ApplicationInput['manifest'],
    workspaceId: string,
  ): Promise<void> {
    const hasRefreshedRegistration =
      await this.applicationManifestApplyService.refreshRegistrationFromManifest(
        {
          applicationRegistrationId,
          manifest,
          sourceType: ApplicationRegistrationSourceType.LOCAL,
          onlyIfOwnedByWorkspaceId: workspaceId,
        },
      );

    if (!hasRefreshedRegistration) {
      return;
    }

    // Public assets are uploaded to workspace storage before the sync, so the
    // logo and gallery images can be copied into the registration's
    // instance-global server files here.
    await this.applicationRegistrationAssetService.storeRegistrationAssets({
      applicationRegistrationId,
      manifestApplication: manifest.application,
      readAsset: (path) =>
        this.readPublicAssetFromWorkspaceStorage({
          workspaceId,
          applicationUniversalIdentifier:
            manifest.application.universalIdentifier,
          path,
        }),
    });
  }

  private async readPublicAssetFromWorkspaceStorage({
    workspaceId,
    applicationUniversalIdentifier,
    path,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    path: string;
  }): Promise<Buffer | null> {
    try {
      const stream = await this.fileStorageService.readFile({
        workspaceId,
        applicationUniversalIdentifier,
        fileFolder: FileFolder.PublicAsset,
        resourcePath: path,
      });

      return await streamToBuffer(stream);
    } catch (error) {
      // A missing or unreadable asset must not fail the whole dev sync; the
      // registration keeps its previously stored file for that path, if any.
      this.logger.warn(
        `Could not read public asset "${path}" for application ${applicationUniversalIdentifier}: ${error.message}`,
      );

      return null;
    }
  }
}
