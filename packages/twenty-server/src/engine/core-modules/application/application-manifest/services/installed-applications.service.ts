import { Injectable } from '@nestjs/common';

import semver from 'semver';
import { type Manifest } from 'twenty-shared/application';
import { doNotTranslate } from 'twenty-shared/i18n';
import { FeatureFlagKey } from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type DeclaredInstalledApplicationInput } from 'src/engine/core-modules/application/application-development/dtos/declared-installed-application.input';
import { ApplicationSyncService } from 'src/engine/core-modules/application/application-manifest/application-sync.service';
import { type DeclaredApplicationComparison } from 'src/engine/core-modules/application/application-manifest/types/declared-application-comparison.type';
import { type InstalledApplicationChange } from 'src/engine/core-modules/application/application-manifest/types/installed-application-change.type';
import { compareDeclaredApplications } from 'src/engine/core-modules/application/application-manifest/utils/compare-declared-applications.util';
import { extractManifestUuids } from 'src/engine/core-modules/application/application-manifest/utils/extract-manifest-uuids.util';
import { findDeclaredVersionObstacle } from 'src/engine/core-modules/application/application-manifest/utils/find-declared-version-obstacle.util';
import { findInstalledFlatApplications } from 'src/engine/core-modules/application/application-manifest/utils/find-installed-flat-applications.util';
import { ApplicationVersionValidationService } from 'src/engine/core-modules/application/application-package/application-version-validation.service';
import { ApplicationRegistrationLookupService } from 'src/engine/core-modules/application/application-registration/application-registration-lookup/application-registration-lookup.service';
import { type ApplicationRegistrationEntity } from 'src/engine/core-modules/application/application-registration/application-registration.entity';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { InstalledApplicationChangeType } from 'src/engine/core-modules/application/enums/installed-application-change-type.enum';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { toApplicationCapabilities } from 'src/engine/core-modules/application/utils/to-application-capabilities.util';
import { toInstalledApplicationsOrThrow } from 'src/engine/core-modules/application/utils/to-installed-applications-or-throw.util';
import { toRequestedIframeMediaPermissionsOrThrow } from 'src/engine/core-modules/application/utils/to-requested-iframe-media-permissions-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

const MAX_REPORTED_USED_ENTITIES = 5;

@Injectable()
export class InstalledApplicationsService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly applicationSyncService: ApplicationSyncService,
    private readonly applicationRegistrationLookupService: ApplicationRegistrationLookupService,
    private readonly applicationVersionValidationService: ApplicationVersionValidationService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async findChangesOrThrow({
    workspaceId,
    applicationUniversalIdentifier,
    installedApplications,
    shouldUninstallUndeclaredApplications,
    manifest,
  }: {
    workspaceId: string;
    applicationUniversalIdentifier: string;
    installedApplications: DeclaredInstalledApplicationInput[];
    shouldUninstallUndeclaredApplications: boolean;
    manifest?: Manifest;
  }): Promise<InstalledApplicationChange[]> {
    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      );
    const isWorkspaceCustomApplication =
      applicationUniversalIdentifier ===
      workspaceCustomFlatApplication.universalIdentifier;
    const declaredApplications = toInstalledApplicationsOrThrow({
      installedApplications,
      applicationUniversalIdentifier,
      isWorkspaceCustomApplication,
    });

    if (!isWorkspaceCustomApplication) {
      return [];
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
      if (isNonEmptyArray(declaredApplications)) {
        throw new ApplicationException(
          doNotTranslate(
            `Declaring installed applications requires the ${FeatureFlagKey.IS_INSTALLED_APPLICATIONS_AS_CODE_ENABLED} feature flag`,
          ),
          ApplicationExceptionCode.INVALID_INPUT,
        );
      }

      // Without the flag nothing is declared, so an empty list must not read as "uninstall everything"
      return [];
    }

    const changes = await this.buildDeclaredApplicationChangesOrThrow({
      comparisons: compareDeclaredApplications({
        declaredApplications,
        flatApplicationMaps,
      }),
      workspaceId,
    });

    if (!shouldUninstallUndeclaredApplications) {
      return changes;
    }

    const declaredUniversalIdentifiers = new Set(
      declaredApplications.map(
        ({ universalIdentifier }) => universalIdentifier,
      ),
    );
    const undeclaredFlatApplications = findInstalledFlatApplications({
      flatApplicationMaps,
      workspaceCustomFlatApplication,
    }).filter(
      ({ universalIdentifier }) =>
        !declaredUniversalIdentifiers.has(universalIdentifier.toLowerCase()),
    );

    for (const flatApplication of undeclaredFlatApplications) {
      await this.applicationService.assertUninstallIsNotBlockedByOtherWorkspaceInstallationsOrThrow(
        { application: flatApplication, workspaceId },
      );
    }

    if (isDefined(manifest)) {
      await this.assertUninstallsAreNotUsedByManifestOrThrow({
        flatApplications: undeclaredFlatApplications,
        manifest,
        workspaceId,
      });
    }

    return [
      ...changes,
      ...undeclaredFlatApplications.map(
        ({ universalIdentifier, name, version }) => ({
          type: InstalledApplicationChangeType.UNINSTALL,
          universalIdentifier,
          name,
          currentVersion: version,
          targetVersion: null,
          requestedCapabilities: [],
          requestedIframeMediaPermissions: [],
        }),
      ),
    ];
  }

  // The sync accepts these references, since it runs while the application is still installed
  private async assertUninstallsAreNotUsedByManifestOrThrow({
    flatApplications,
    manifest,
    workspaceId,
  }: {
    flatApplications: FlatApplication[];
    manifest: Manifest;
    workspaceId: string;
  }): Promise<void> {
    const manifestUuids = extractManifestUuids(manifest);
    const obstacles: string[] = [];

    for (const { universalIdentifier, name } of flatApplications) {
      const deletedEntities =
        await this.applicationSyncService.findEntitiesDeletedByUninstall({
          applicationUniversalIdentifier: universalIdentifier,
          workspaceId,
        });
      const usedEntities = deletedEntities.filter((deletedEntity) =>
        manifestUuids.has(deletedEntity.universalIdentifier.toLowerCase()),
      );

      if (isNonEmptyArray(usedEntities)) {
        obstacles.push(
          `${name} (${universalIdentifier}) for ${usedEntities
            .slice(0, MAX_REPORTED_USED_ENTITIES)
            .map(
              (usedEntity) =>
                `${usedEntity.metadataName} ${usedEntity.universalIdentifier}`,
            )
            .join(', ')}`,
        );
      }
    }

    if (isNonEmptyArray(obstacles)) {
      this.throwMismatch(
        `Applications cannot be uninstalled while the manifest still uses them: ${obstacles.join('; ')}`,
      );
    }
  }

  private async buildDeclaredApplicationChangesOrThrow({
    comparisons,
    workspaceId,
  }: {
    comparisons: DeclaredApplicationComparison[];
    workspaceId: string;
  }): Promise<InstalledApplicationChange[]> {
    const changes: InstalledApplicationChange[] = [];
    const obstacles: string[] = [];

    for (const comparison of comparisons) {
      const {
        universalIdentifier,
        version,
        shouldAutoUpgrade,
        isOAuthClient,
        hasExpectedVersion,
        hasExpectedAutoUpgrade,
      } = comparison;
      const flatApplication = isOAuthClient
        ? undefined
        : comparison.flatApplication;

      // Before any upgrade, so that a background one cannot move a pinned version meanwhile
      if (isDefined(flatApplication) && !hasExpectedAutoUpgrade) {
        changes.push(
          this.buildAutoUpgradeChange({
            universalIdentifier,
            name: flatApplication.name,
            currentVersion: flatApplication.version,
            shouldAutoUpgrade: shouldAutoUpgrade === true,
          }),
        );
      }

      const isAtExpectedVersion =
        isDefined(flatApplication) && hasExpectedVersion;

      if (isAtExpectedVersion && shouldAutoUpgrade !== true) {
        continue;
      }

      const applicationRegistration =
        await this.applicationRegistrationLookupService.findOneByUniversalIdentifierGlobal(
          universalIdentifier,
        );

      if (isAtExpectedVersion) {
        if (
          isDefined(applicationRegistration) &&
          (await this.canUpgradeToLatestVersion({
            applicationRegistration,
            currentVersion: flatApplication.version,
            workspaceId,
          }))
        ) {
          changes.push(
            this.buildInstallOrUpgradeChange({
              flatApplication,
              applicationRegistration,
              targetVersion: applicationRegistration.latestAvailableVersion,
            }),
          );
        }

        continue;
      }

      if (!isDefined(applicationRegistration)) {
        obstacles.push(
          `application ${universalIdentifier} is not registered on this server`,
        );
        continue;
      }

      const obstacle =
        this.findDowngradeObstacle(comparison) ??
        findDeclaredVersionObstacle({
          universalIdentifier,
          declaredVersion: version,
          applicationRegistration,
        });

      if (isDefined(obstacle)) {
        obstacles.push(obstacle);
        continue;
      }

      changes.push(
        this.buildInstallOrUpgradeChange({
          flatApplication,
          applicationRegistration,
          targetVersion:
            version ?? applicationRegistration.latestAvailableVersion,
        }),
      );

      if (
        !isDefined(flatApplication) &&
        isDefined(shouldAutoUpgrade) &&
        // What an install sets
        shouldAutoUpgrade !== applicationRegistration.isListed
      ) {
        changes.push(
          this.buildAutoUpgradeChange({
            universalIdentifier,
            name: applicationRegistration.name,
            currentVersion: null,
            shouldAutoUpgrade,
          }),
        );
      }
    }

    if (isNonEmptyArray(obstacles)) {
      this.throwMismatch(
        `Declared applications cannot be installed: ${obstacles.join('; ')}`,
      );
    }

    return changes;
  }

  private buildInstallOrUpgradeChange({
    flatApplication,
    applicationRegistration: { universalIdentifier, name, manifest },
    targetVersion,
  }: {
    flatApplication: FlatApplication | undefined;
    applicationRegistration: ApplicationRegistrationEntity;
    targetVersion: string | null;
  }): InstalledApplicationChange {
    return {
      type: isDefined(flatApplication?.version)
        ? InstalledApplicationChangeType.UPGRADE
        : InstalledApplicationChangeType.INSTALL,
      universalIdentifier,
      name,
      currentVersion: flatApplication?.version ?? null,
      targetVersion,
      requestedCapabilities: toApplicationCapabilities(
        manifest?.application?.requestedCapabilities,
      ),
      requestedIframeMediaPermissions: toRequestedIframeMediaPermissionsOrThrow(
        manifest?.application?.requestedIframeMediaPermissions,
      ),
    };
  }

  private buildAutoUpgradeChange({
    universalIdentifier,
    name,
    currentVersion,
    shouldAutoUpgrade,
  }: {
    universalIdentifier: string;
    name: string;
    currentVersion: string | null;
    shouldAutoUpgrade: boolean;
  }): InstalledApplicationChange {
    return {
      type: shouldAutoUpgrade
        ? InstalledApplicationChangeType.ENABLE_AUTO_UPGRADE
        : InstalledApplicationChangeType.DISABLE_AUTO_UPGRADE,
      universalIdentifier,
      name,
      currentVersion,
      targetVersion: null,
      requestedCapabilities: [],
      requestedIframeMediaPermissions: [],
    };
  }

  // Skips what background auto-upgrades skip, since the installed version already satisfies the declaration
  private async canUpgradeToLatestVersion({
    applicationRegistration: { sourceType, latestAvailableVersion, manifest },
    currentVersion,
    workspaceId,
  }: {
    applicationRegistration: ApplicationRegistrationEntity;
    currentVersion: string | null;
    workspaceId: string;
  }): Promise<boolean> {
    if (
      sourceType === ApplicationRegistrationSourceType.LOCAL ||
      sourceType === ApplicationRegistrationSourceType.OAUTH_ONLY ||
      !isDefined(latestAvailableVersion) ||
      !isDefined(semver.valid(latestAvailableVersion))
    ) {
      return false;
    }

    if (
      isDefined(currentVersion) &&
      isDefined(semver.valid(currentVersion)) &&
      !semver.gt(latestAvailableVersion, currentVersion)
    ) {
      return false;
    }

    const { compatible } =
      await this.applicationVersionValidationService.validateWorkspaceCompatibility(
        {
          requiredServerVersion:
            manifest?.application.requiredServerVersionRange ?? undefined,
          workspaceId,
        },
      );

    return compatible;
  }

  private findDowngradeObstacle({
    universalIdentifier,
    version,
    flatApplication,
  }: DeclaredApplicationComparison): string | undefined {
    if (!isDefined(version) || !isDefined(flatApplication?.version)) {
      return undefined;
    }

    const progression =
      this.applicationVersionValidationService.validateVersionProgression({
        incomingVersion: version,
        currentVersion: flatApplication.version,
        universalIdentifier,
        action: 'install',
      });

    return progression.allowed ? undefined : progression.message;
  }

  private throwMismatch(message: string): never {
    throw new ApplicationException(
      doNotTranslate(message),
      ApplicationExceptionCode.INSTALLED_APPLICATIONS_MISMATCH,
    );
  }
}
