import { ApplicationSourceService } from 'src/engine/core-modules/application/application-manifest/services/application-source.service';
import { Inject, Injectable, Logger } from '@nestjs/common';

import { type Manifest } from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import { ALL_METADATA_NAME } from 'twenty-shared/metadata';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { PackageJson } from 'type-fest';
import { v4 } from 'uuid';

import {
  APPLICATION_UNINSTALL_STEPS,
  type ApplicationUninstallStep,
} from 'src/engine/core-modules/application/application-install/constants/application-uninstall-steps.constant';
import { type ApplicationLifecycleProgressReporter } from 'src/engine/core-modules/application/application-install/types/application-lifecycle-progress-reporter.type';
import { createApplicationLifecycleProgressReporter } from 'src/engine/core-modules/application/application-install/utils/create-application-lifecycle-progress-reporter.util';
import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { PrincipalBaseAccessRoleService } from 'src/engine/permissions/principal-base-access-role/services/principal-base-access-role.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { resolveSyncedApplicationCapabilities } from 'src/engine/core-modules/application/utils/resolve-synced-application-capabilities.util';
import { resolveSyncedApplicationIframeMediaPermissions } from 'src/engine/core-modules/application/utils/resolve-synced-application-iframe-media-permissions.util';
import { toApplicationCapabilities } from 'src/engine/core-modules/application/utils/to-application-capabilities.util';
import { toApplicationBillingPricesOrThrow } from 'src/engine/core-modules/application/utils/to-application-billing-prices-or-throw.util';
import { toAllowedOutboundHostsOrThrow } from 'src/engine/core-modules/application/utils/to-allowed-outbound-hosts-or-throw.util';
import { toRequestedIframeMediaPermissionsOrThrow } from 'src/engine/core-modules/application/utils/to-requested-iframe-media-permissions-or-throw.util';
import { ApplicationManifestMigrationService } from 'src/engine/core-modules/application/application-manifest/application-manifest-migration.service';
import { ApplicationUninstallService } from 'src/engine/core-modules/application/application-manifest/services/application-uninstall.service';
import { enrichApplicationManifestSyncError } from 'src/engine/core-modules/application/application-manifest/utils/enrich-application-manifest-sync-error.util';
import { ApplicationTranslationSyncService } from 'src/engine/core-modules/application/application-translation/application-translation-sync.service';
import { addDependentFieldDeletionsOfOtherApplicationsToOperationRecord } from 'src/engine/core-modules/application/application-manifest/utils/add-dependent-field-deletions-of-other-applications-to-operation-record.util';
import { getApplicationSubAllFlatEntityMaps } from 'src/engine/core-modules/application/application-manifest/utils/get-application-sub-all-flat-entity-maps.util';
import { ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationDependencyFilesService } from 'src/engine/core-modules/application/application-package/application-dependency-files.service';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { ApplicationState } from 'src/engine/core-modules/application/enums/application-state.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN } from 'src/engine/core-modules/logic-function/logic-function-drivers/constants/logic-function-driver-factory.token';
import { type LogicFunctionDriverFactory } from 'src/engine/core-modules/logic-function/logic-function-drivers/logic-function-driver.factory';
import { findInstalledApplicationMismatches } from 'src/engine/core-modules/application/application-manifest/utils/find-installed-application-mismatches.util';
import { toInstalledApplicationsOrThrow } from 'src/engine/core-modules/application/utils/to-installed-applications-or-throw.util';
import { findReservedVariableNamesInApplicationManifest } from 'src/engine/core-modules/application/utils/find-reserved-variable-names-in-application-manifest.util';
import { type AllFlatEntityOperationRecordByMetadataName } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-operation-record-by-metadata-name.type';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { findActiveFlatApplicationByUniversalIdentifier } from 'src/engine/core-modules/application/utils/find-active-flat-application-by-universal-identifier.util';
import { fromApplicationEntityToFlatApplication } from 'src/engine/core-modules/application/utils/from-application-entity-to-flat-application.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { WorkspaceMigration } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/types/workspace-migration.type';
import { InFlightDeferredWorkspaceOperationsService } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/services/in-flight-deferred-workspace-operations.service';
import { type ApplicationManifestSyncResult } from 'src/engine/core-modules/application/application-manifest/types/application-manifest-sync-result.type';

@Injectable()
export class ApplicationSyncService {
  private readonly logger = new Logger(ApplicationSyncService.name);

  constructor(
    private readonly applicationService: ApplicationService,
    private readonly applicationSourceService: ApplicationSourceService,
    private readonly applicationManifestMigrationService: ApplicationManifestMigrationService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly applicationDependencyFilesService: ApplicationDependencyFilesService,
    private readonly applicationTranslationSyncService: ApplicationTranslationSyncService,
    @Inject(LOGIC_FUNCTION_DRIVER_FACTORY_TOKEN)
    private readonly logicFunctionDriverFactory: LogicFunctionDriverFactory,
    private readonly applicationUninstallService: ApplicationUninstallService,
    private readonly applicationGrantRoleService: ApplicationGrantRoleService,
    private readonly principalBaseAccessRoleService: PrincipalBaseAccessRoleService,
    private readonly inFlightDeferredWorkspaceOperationsService: InFlightDeferredWorkspaceOperationsService,
  ) {}

  public async synchronizeFromManifest({
    workspaceId,
    manifest,
    applicationRegistrationId,
    dryRun = false,
    inferDeletionFromMissingEntities = true,
    persistVersion = true,
    shouldDeferActions,
  }: {
    workspaceId: string;
    manifest: Manifest;
    applicationRegistrationId?: string;
    dryRun?: boolean;
    inferDeletionFromMissingEntities?: boolean;
    persistVersion?: boolean;
    shouldDeferActions?: boolean;
  }): Promise<ApplicationManifestSyncResult> {
    this.applicationSourceService.validateOrThrow(manifest);
    // Checked upfront: server variables reach the registration only after the workspace changes
    const reservedVariableNames =
      findReservedVariableNamesInApplicationManifest(manifest.application);

    if (reservedVariableNames.length > 0) {
      throw new ApplicationException(
        `Variable names are reserved: ${reservedVariableNames.join(', ')}`,
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    toRequestedIframeMediaPermissionsOrThrow(
      manifest.application.requestedIframeMediaPermissions,
    );
    toAllowedOutboundHostsOrThrow(manifest.application.allowedOutboundHosts);
    toApplicationBillingPricesOrThrow(manifest.application.billing?.prices);
    await this.assertInstalledApplicationsMatchOrThrow({
      workspaceId,
      manifest,
    });

    const ownerFlatApplication: FlatApplication = dryRun
      ? await this.resolveDryRunOwnerFlatApplication({ workspaceId, manifest })
      : await this.syncApplication({
          workspaceId,
          manifest,
          applicationRegistrationId,
          persistVersion,
        });

    let syncResult: ApplicationManifestSyncResult;

    try {
      syncResult =
        await this.applicationManifestMigrationService.syncMetadataFromManifest(
          {
            manifest,
            workspaceId,
            ownerFlatApplication,
            dryRun,
            inferDeletionFromMissingEntities,
            shouldDeferActions,
          },
        );
    } catch (error) {
      throw enrichApplicationManifestSyncError({ error, manifest });
    }

    if (!dryRun) {
      try {
        await this.applicationSourceService.store({ workspaceId, manifest });
      } catch (error) {
        this.logger.warn(
          `Application ${manifest.application.universalIdentifier} sync succeeded in workspace ${workspaceId} but its source inventory could not be stored: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    if (!dryRun && isDefined(ownerFlatApplication.applicationRegistrationId)) {
      // Non-critical and self-healing on next sync, so a failure must not abort the install
      try {
        await this.applicationTranslationSyncService.syncFromManifest({
          applicationRegistrationId:
            ownerFlatApplication.applicationRegistrationId,
          translations: manifest.translations,
        });
      } catch (error) {
        this.logger.warn(
          `Failed to sync application translations for registration ${ownerFlatApplication.applicationRegistrationId}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    this.logger.log(
      `Application sync from manifest ${dryRun ? 'plan computed (dry run)' : 'completed'}`,
    );

    return syncResult;
  }

  public async assertInstalledApplicationsMatchOrThrow({
    workspaceId,
    manifest,
  }: {
    workspaceId: string;
    manifest: Manifest;
  }): Promise<void> {
    if (!isDefined(manifest.installedApplications)) {
      return;
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const installedApplications = toInstalledApplicationsOrThrow({
      installedApplications: manifest.installedApplications,
      applicationUniversalIdentifier: manifest.application.universalIdentifier,
      isWorkspaceCustomApplication:
        manifest.application.universalIdentifier ===
        workspaceCustomFlatApplication.universalIdentifier,
    });

    if (!isNonEmptyArray(installedApplications)) {
      return;
    }

    const { flatApplicationMaps, featureFlagsMap } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
        'featureFlagsMap',
      ]);

    if (
      featureFlagsMap[
        FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED
      ] !== true
    ) {
      throw new ApplicationException(
        doNotTranslate(
          `Declaring installed applications requires the ${FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED} feature flag`,
        ),
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const mismatches = findInstalledApplicationMismatches({
      installedApplications,
      flatApplicationMaps,
    });

    if (mismatches.length > 0) {
      throw new ApplicationException(
        doNotTranslate(
          `Installed applications do not match the workspace: ${mismatches.join('; ')}`,
        ),
        ApplicationExceptionCode.INSTALLED_APPLICATIONS_MISMATCH,
      );
    }
  }

  private async resolveDryRunOwnerFlatApplication({
    workspaceId,
    manifest,
  }: {
    workspaceId: string;
    manifest: Manifest;
  }): Promise<FlatApplication> {
    const { flatApplicationMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatApplicationMaps',
      ]);
    const installedApplication = findActiveFlatApplicationByUniversalIdentifier(
      flatApplicationMaps,
      manifest.application.universalIdentifier,
    );

    return (
      installedApplication ??
      this.buildVirtualDryRunFlatApplication({ manifest, workspaceId })
    );
  }

  private buildVirtualDryRunFlatApplication({
    manifest,
    workspaceId,
  }: {
    manifest: Manifest;
    workspaceId: string;
  }): FlatApplication {
    const now = new Date();

    return {
      id: v4(),
      workspaceId,
      universalIdentifier: manifest.application.universalIdentifier,
      name: manifest.application.displayName,
      description: manifest.application.description ?? null,
      logo: manifest.application.logo ?? manifest.application.logoUrl ?? null,
      logoFileId: null,
      version: null,
      sourceType: ApplicationRegistrationSourceType.LOCAL,
      state: ApplicationState.INSTALLED,
      sourcePath: manifest.application.universalIdentifier,
      packageJsonChecksum: null,
      packageJsonFileId: null,
      yarnLockChecksum: null,
      yarnLockFileId: null,
      availablePackages: {},
      billing: manifest.application.billing ?? {},
      acceptedBillingPrices: null,
      acceptedBillingOperationAmounts: null,
      grantedCapabilities: toApplicationCapabilities(
        manifest.application.requestedCapabilities,
      ),
      grantedIframeMediaPermissions: toRequestedIframeMediaPermissionsOrThrow(
        manifest.application.requestedIframeMediaPermissions,
      ),
      allowedOutboundHosts: toAllowedOutboundHostsOrThrow(
        manifest.application.allowedOutboundHosts,
      ),
      logicFunctionLayerId: null,
      requestedRoleId: null,
      requestedRoleUniversalIdentifier: null,
      defaultRole: null,
      settingsCustomTabFrontComponentId: null,
      uninstallLogicFunctionId: null,
      permissionsApprovalLogicFunctionId: null,
      healthCheckLogicFunctionId: null,
      isUserHealthCheckEnabled: false,
      uninstallHookCompletedForRequestedAt: null,
      canBeUninstalled: true,
      autoUpgrade: false,
      isSdkLayerStale: false,
      sdkClientCoreChecksum: null,
      frontComponentSharedDependenciesChecksum: null,
      frontComponentSharedDependenciesBuiltPath: null,
      applicationRegistrationId: null,
      primaryPublicDomainId: null,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
  }

  // Lets the pre-install hook resolve its logic function before the full migrations run
  public async preInstallSynchronizeFromManifest({
    workspaceId,
    manifest,
    applicationRegistrationId,
  }: {
    workspaceId: string;
    manifest: Manifest;
    applicationRegistrationId?: string;
  }): Promise<void> {
    if (!isDefined(manifest.application.preInstallLogicFunction)) {
      return;
    }

    const ownerFlatApplication = await this.syncApplication({
      workspaceId,
      manifest,
      applicationRegistrationId,
      persistVersion: false,
    });

    await this.applicationManifestMigrationService.syncPreInstallLogicFunctionFromManifest(
      {
        manifest,
        workspaceId,
        ownerFlatApplication,
      },
    );

    this.logger.log('Pre-install sync from manifest completed');
  }

  private async syncApplication({
    workspaceId,
    manifest,
    applicationRegistrationId,
    persistVersion,
  }: {
    workspaceId: string;
    manifest: Manifest;
    applicationRegistrationId?: string;
    persistVersion: boolean;
  }): Promise<FlatApplication> {
    const name = manifest.application.displayName;
    const applicationUniversalIdentifier =
      manifest.application.universalIdentifier;

    const { packageJsonContent, storedFilesChecksums } =
      await this.applicationDependencyFilesService.getVerifiedDependencyContentsOrThrow(
        {
          workspaceId,
          applicationUniversalIdentifier,
          declaredChecksums: manifest.application,
        },
      );
    const packageJson = JSON.parse(packageJsonContent) as PackageJson;

    const application =
      await this.applicationService.findOneApplicationWithRelationsOrThrow({
        universalIdentifier: manifest.application.universalIdentifier,
        workspaceId,
      });

    const resolvedRegistrationId =
      applicationRegistrationId ?? application.applicationRegistrationId;

    const frontComponentSharedDependenciesChecksum =
      manifest.application.frontComponentSharedDependencies?.builtChecksum ??
      null;
    const frontComponentSharedDependenciesBuiltPath =
      manifest.application.frontComponentSharedDependencies?.builtPath ?? null;

    const updatedApplication = await this.applicationService.update(
      application.id,
      {
        name,
        description: manifest.application.description,
        logo: manifest.application.logo ?? manifest.application.logoUrl ?? null,
        ...(persistVersion ? { version: packageJson.version } : {}),
        packageJsonChecksum: storedFilesChecksums.packageJsonChecksum,
        yarnLockChecksum: storedFilesChecksums.yarnLockChecksum,
        billing: manifest.application.billing ?? {},
        grantedCapabilities: resolveSyncedApplicationCapabilities({
          sourceType: application.sourceType,
          grantedCapabilities: application.grantedCapabilities,
          requestedCapabilities: manifest.application.requestedCapabilities,
        }),
        grantedIframeMediaPermissions:
          resolveSyncedApplicationIframeMediaPermissions({
            sourceType: application.sourceType,
            grantedIframeMediaPermissions:
              application.grantedIframeMediaPermissions,
            requestedIframeMediaPermissions:
              manifest.application.requestedIframeMediaPermissions,
          }),
        allowedOutboundHosts: toAllowedOutboundHostsOrThrow(
          manifest.application.allowedOutboundHosts,
        ),
        frontComponentSharedDependenciesChecksum,
        frontComponentSharedDependenciesBuiltPath,
        applicationRegistrationId: resolvedRegistrationId,
        workspaceId,
      },
    );

    if (
      application.frontComponentSharedDependenciesChecksum !==
      frontComponentSharedDependenciesChecksum
    ) {
      await this.applicationService.broadcastFrontComponentSharedDependenciesChecksumUpdates(
        {
          workspaceId,
          applicationId: application.id,
          frontComponentSharedDependenciesChecksum,
        },
      );
    }

    const { flatRoleMaps } = await this.workspaceCacheService.getOrRecompute(
      workspaceId,
      ['flatRoleMaps'],
    );

    return fromApplicationEntityToFlatApplication({
      applicationEntity: updatedApplication,
      roleIdToUniversalIdentifierMap: new Map(
        Object.entries(flatRoleMaps.universalIdentifierById),
      ),
    });
  }

  public async uninstallApplication({
    workspaceId,
    applicationUniversalIdentifier,
    shouldRunUninstallHook = true,
    progressReporter = createApplicationLifecycleProgressReporter({
      steps: APPLICATION_UNINSTALL_STEPS,
    }),
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    shouldRunUninstallHook?: boolean;
    progressReporter?: ApplicationLifecycleProgressReporter<ApplicationUninstallStep>;
  }): Promise<WorkspaceMigration> {
    const application =
      await this.applicationService.findOneApplicationWithRelationsOrThrow({
        universalIdentifier: applicationUniversalIdentifier,
        workspaceId,
      });

    if (!application.canBeUninstalled) {
      throw new ApplicationException(
        'This application cannot be uninstalled.',
        ApplicationExceptionCode.FORBIDDEN,
      );
    }

    return await this.runUninstall({
      application,
      workspaceId,
      applicationUniversalIdentifier,
      shouldRunUninstallHook,
      progressReporter,
    });
  }

  private async runUninstall({
    application,
    workspaceId,
    applicationUniversalIdentifier,
    shouldRunUninstallHook,
    progressReporter,
  }: {
    application: ApplicationEntity;
    workspaceId: string;
    applicationUniversalIdentifier: string;
    shouldRunUninstallHook: boolean;
    progressReporter: ApplicationLifecycleProgressReporter<ApplicationUninstallStep>;
  }): Promise<WorkspaceMigration> {
    await this.inFlightDeferredWorkspaceOperationsService.throwIfSchemaAffectingOperationsAreInProgress(
      workspaceId,
    );

    if (shouldRunUninstallHook) {
      await this.applicationUninstallService.runUninstallHookBestEffort({
        application,
        workspaceId,
      });
    }

    await progressReporter.reportStepCompleted('UNINSTALL_HOOK');

    // The grant and base access roles are owned by the workspace custom application, so the deletions below miss them
    await this.applicationGrantRoleService.deleteGrantRole({
      workspaceId,
      applicationId: application.id,
    });
    await this.principalBaseAccessRoleService.deletePrincipalBaseAccessRole({
      workspaceId,
      principal: { type: 'application', applicationId: application.id },
    });

    const flatEntityMapsCacheKeys = Object.values(ALL_METADATA_NAME).map(
      getMetadataFlatEntityMapsKey,
    );

    const fromAllFlatEntityMaps =
      await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        flatEntityMapsCacheKeys,
      );

    const applicationFromAllFlatEntityMaps = getApplicationSubAllFlatEntityMaps(
      {
        applicationIds: [application.id],
        fromAllFlatEntityMaps,
      },
    );

    // Unlike manifest omission, uninstall also removes engine-owned and workspace-local metadata
    const applicationDeletionRecordByMetadataName: AllFlatEntityOperationRecordByMetadataName =
      Object.fromEntries(
        Object.values(ALL_METADATA_NAME).map((metadataName) => [
          metadataName,
          {
            flatEntityToCreate: {},
            flatEntityToUpdate: {},
            flatEntityToDelete:
              applicationFromAllFlatEntityMaps[
                getMetadataFlatEntityMapsKey(metadataName)
              ].byUniversalIdentifier,
          },
        ]),
      );

    const allFlatEntityOperationRecordByMetadataName =
      addDependentFieldDeletionsOfOtherApplicationsToOperationRecord({
        allFlatEntityOperationRecordByMetadataName:
          applicationDeletionRecordByMetadataName,
        flatFieldMetadataMaps: fromAllFlatEntityMaps.flatFieldMetadataMaps,
        flatIndexMaps: fromAllFlatEntityMaps.flatIndexMaps,
      });

    await progressReporter.reportStepCompleted('COMPUTE_METADATA_TO_DELETE');

    const validateAndBuildResult =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigrationFromRecord(
        {
          isSystemBuild: true,
          applicationUniversalIdentifier,
          allFlatEntityOperationRecordByMetadataName,
          workspaceId,
        },
      );

    if (validateAndBuildResult.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        validateAndBuildResult,
        'Validation errors occurred while uninstalling application',
      );
    }

    await progressReporter.reportStepCompleted('RUN_WORKSPACE_MIGRATION');

    await this.applicationService.delete({
      universalIdentifier: applicationUniversalIdentifier,
      workspaceId,
    });

    await progressReporter.reportStepCompleted('DELETE_APPLICATION');

    await this.cleanupApplicationRuntimeResources({
      workspaceId,
      applicationUniversalIdentifier,
    });

    await progressReporter.reportStepCompleted('CLEANUP_RUNTIME_RESOURCES');

    return validateAndBuildResult.workspaceMigration;
  }

  private async cleanupApplicationRuntimeResources({
    workspaceId,
    applicationUniversalIdentifier,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
  }): Promise<void> {
    try {
      const driver = this.logicFunctionDriverFactory.getCurrentDriver();

      await driver.deleteApplicationResources({
        workspaceId,
        applicationUniversalIdentifier,
      });
    } catch (error) {
      this.logger.warn(
        `Failed to clean up runtime resources for application ${applicationUniversalIdentifier} in workspace ${workspaceId}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
