import { Injectable } from '@nestjs/common';

import {
  getDeclaredLegacyRoleRecordsPermissionsKeys,
  type Manifest,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { ApplicationGrantRoleService } from 'src/engine/core-modules/application/application-grant-role/services/application-grant-role.service';
import { ApplicationSyncService } from 'src/engine/core-modules/application/application-manifest/application-sync.service';
import { ApplicationRegistrationService } from 'src/engine/core-modules/application/application-registration/application-registration.service';
import { ApplicationRegistrationSourceType } from 'src/engine/core-modules/application/application-registration/enums/application-registration-source-type.enum';
import { type ApplicationEntity } from 'src/engine/core-modules/application/application.entity';
import { SdkClientGenerationService } from 'src/engine/core-modules/sdk-client/sdk-client-generation.service';
import { type ApplicationManifestSyncResult } from 'src/engine/core-modules/application/application-manifest/types/application-manifest-sync-result.type';

// Shared by marketplace/tarball installs and CLI dev sync so every source
// applies a manifest through the same steps with the same guards.
@Injectable()
export class ApplicationManifestApplyService {
  constructor(
    private readonly applicationSyncService: ApplicationSyncService,
    private readonly sdkClientGenerationService: SdkClientGenerationService,
    private readonly applicationRegistrationService: ApplicationRegistrationService,
    private readonly applicationGrantRoleService: ApplicationGrantRoleService,
  ) {}

  async applyManifestToWorkspace({
    workspaceId,
    manifest,
    applicationRegistrationId,
    application,
    forceSdkClientGeneration = false,
    inferDeletionFromMissingEntities = true,
    persistVersion,
    shouldDeferActions,
  }: {
    workspaceId: string;
    manifest: Manifest;
    applicationRegistrationId?: string;
    application: Pick<
      ApplicationEntity,
      'id' | 'universalIdentifier' | 'version'
    >;
    inferDeletionFromMissingEntities?: boolean;
    // Installs and upgrades force regeneration so function-only upgrades pick
    // up SDK-level changes; dev sync relies on first-apply/schema-change to
    // avoid regenerating on every save.
    forceSdkClientGeneration?: boolean;
    persistVersion?: boolean;
    shouldDeferActions?: boolean;
  }): Promise<
    ApplicationManifestSyncResult & { hasPendingPermissions: boolean }
  > {
    // The application version is only persisted by a successful sync: no
    // version means no sync ever completed, so the SDK client must be
    // generated regardless of schema changes.
    const isFirstApply = !isDefined(application.version);

    const previousRequestedPermissions = isFirstApply
      ? undefined
      : await this.applicationGrantRoleService.findRequestedPermissions({
          workspaceId,
          applicationId: application.id,
        });

    const {
      workspaceMigration,
      hasSchemaMetadataChanged,
      cascadeDeletionParentByUniversalIdentifier,
    } = await this.applicationSyncService.synchronizeFromManifest({
      workspaceId,
      manifest,
      applicationRegistrationId,
      inferDeletionFromMissingEntities,
      persistVersion,
      shouldDeferActions,
    });

    const requestedRole = manifest.roles.find(
      (role) =>
        role.universalIdentifier ===
        manifest.application.defaultRoleUniversalIdentifier,
    );

    const { hasPendingPermissions } =
      await this.applicationGrantRoleService.upsertGrantRole({
        workspaceId,
        applicationId: application.id,
        isFirstInstall: isFirstApply,
        previousRequestedPermissions,
        // A partial sync can leave the default role out: it then keeps the legacy treatment
        isRequestedRoleDeclaredWithLegacyProperties:
          !isDefined(requestedRole) ||
          getDeclaredLegacyRoleRecordsPermissionsKeys({ role: requestedRole })
            .length > 0,
      });

    if (forceSdkClientGeneration || isFirstApply || hasSchemaMetadataChanged) {
      await this.sdkClientGenerationService.generateSdkClientForApplication({
        workspaceId,
        applicationId: application.id,
        applicationUniversalIdentifier: application.universalIdentifier,
        trigger: 'manifest-sync',
      });
    }

    return {
      workspaceMigration,
      hasSchemaMetadataChanged,
      cascadeDeletionParentByUniversalIdentifier,
      hasPendingPermissions,
    };
  }

  async refreshRegistrationFromManifest({
    applicationRegistrationId,
    manifest,
    sourceType,
    latestAvailableVersion,
    preventVersionDowngrade,
    onlyIfOwnedByWorkspaceId,
  }: {
    applicationRegistrationId: string;
    manifest: Manifest;
    sourceType?: ApplicationRegistrationSourceType;
    latestAvailableVersion?: string;
    preventVersionDowngrade?: boolean;
    // The registration is instance-global: for catalog-synced (npm) apps it
    // is the marketplace entry and OAuth identity shared by every workspace.
    // Callers acting on behalf of a workspace (dev sync) pass their
    // workspaceId so only registrations owned by that workspace (and not
    // npm-sourced) are written.
    onlyIfOwnedByWorkspaceId?: string;
  }): Promise<boolean> {
    if (isDefined(onlyIfOwnedByWorkspaceId)) {
      const registration =
        await this.applicationRegistrationService.findOneByIdGlobal(
          applicationRegistrationId,
        );

      if (
        registration.sourceType === ApplicationRegistrationSourceType.NPM ||
        registration.ownerWorkspaceId !== onlyIfOwnedByWorkspaceId
      ) {
        return false;
      }
    }

    const manifestUpdate =
      await this.applicationRegistrationService.updateFromManifest({
        applicationRegistrationId,
        manifest,
        sourceType,
        latestAvailableVersion,
        preventVersionDowngrade,
      });

    return isDefined(manifestUpdate);
  }
}
