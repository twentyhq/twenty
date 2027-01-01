import { Injectable, Logger } from '@nestjs/common';

import {
  getObjectPermissionUniversalIdentifier,
  TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { type FlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/types/flat-object-permission.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { INBOX_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/internal/inbox-thread-access/constants/inbox-object-universal-identifiers.constant';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';

type ObjectPermissionOperations = {
  flatEntityToCreate: (UniversalFlatObjectPermission & { id: string })[];
  flatEntityToUpdate: UniversalFlatObjectPermission[];
  flatEntityToDelete: [];
};

type RoleChatObject = {
  flatRole: FlatRole;
  objectMetadataUniversalIdentifier: string;
  objectPermission: FlatObjectPermission | undefined;
};

const REVOKED_RECORDS_PERMISSIONS = {
  canReadObjectRecords: false,
  canUpdateObjectRecords: false,
  canSoftDeleteObjectRecords: false,
  canDestroyObjectRecords: false,
};

const isRevoked = (objectPermission: FlatObjectPermission): boolean =>
  isDefined(objectPermission.canReadObjectRecords) &&
  !objectPermission.canReadObjectRecords &&
  isDefined(objectPermission.canUpdateObjectRecords) &&
  !objectPermission.canUpdateObjectRecords &&
  isDefined(objectPermission.canSoftDeleteObjectRecords) &&
  !objectPermission.canSoftDeleteObjectRecords &&
  isDefined(objectPermission.canDestroyObjectRecords) &&
  !objectPermission.canDestroyObjectRecords;

@Injectable()
export class InboxRoleWideAccessService {
  private readonly logger = new Logger(InboxRoleWideAccessService.name);

  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async revokeOrThrow({
    workspaceId,
    isDryRun,
  }: {
    workspaceId: string;
    isDryRun: boolean;
  }): Promise<void> {
    const now = new Date().toISOString();
    const roleChatObjects = await this.findUserRoleChatObjects(workspaceId);
    const operationsByApplication = new Map<
      string,
      ObjectPermissionOperations
    >();

    for (const {
      flatRole,
      objectMetadataUniversalIdentifier,
      objectPermission,
    } of roleChatObjects) {
      if (!isDefined(objectPermission)) {
        const { applicationUniversalIdentifier } = flatRole;

        this.getOrCreateOperations({
          operationsByApplication,
          applicationUniversalIdentifier,
        }).flatEntityToCreate.push({
          id: v7(),
          universalIdentifier: getObjectPermissionUniversalIdentifier({
            applicationUniversalIdentifier,
            roleUniversalIdentifier: flatRole.universalIdentifier,
            objectUniversalIdentifier: objectMetadataUniversalIdentifier,
          }),
          applicationUniversalIdentifier,
          roleUniversalIdentifier: flatRole.universalIdentifier,
          objectMetadataUniversalIdentifier,
          ...REVOKED_RECORDS_PERMISSIONS,
          canCreateObjectRecords: flatRole.canCreateAllObjectRecords,
          createdAt: now,
          updatedAt: now,
        });

        continue;
      }

      if (isRevoked(objectPermission)) {
        continue;
      }

      this.logger.warn(
        `Workspace ${workspaceId}: role ${flatRole.label} has its own permissions on chat object ${objectMetadataUniversalIdentifier}, which are replaced`,
      );
      this.getOrCreateOperations({
        operationsByApplication,
        applicationUniversalIdentifier:
          objectPermission.applicationUniversalIdentifier,
      }).flatEntityToUpdate.push({
        ...objectPermission,
        ...REVOKED_RECORDS_PERMISSIONS,
        updatedAt: now,
      });
    }

    await this.runOperationsOrThrow({
      workspaceId,
      operationsByApplication,
      isDryRun,
    });
  }

  private async findUserRoleChatObjects(
    workspaceId: string,
  ): Promise<RoleChatObject[]> {
    const { flatRoleMaps, flatObjectPermissionMaps, flatObjectMetadataMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatObjectPermissionMaps',
        'flatObjectMetadataMaps',
      ]);
    const objectMetadataUniversalIdentifiers =
      INBOX_OBJECT_UNIVERSAL_IDENTIFIERS.filter((universalIdentifier) =>
        isDefined(
          flatObjectMetadataMaps.byUniversalIdentifier[universalIdentifier],
        ),
      );

    return Object.values(flatRoleMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(({ canBeAssignedToUsers }) => canBeAssignedToUsers)
      .flatMap((flatRole) => {
        const objectPermissionByObjectUniversalIdentifier = new Map(
          flatRole.objectPermissionUniversalIdentifiers
            .map(
              (universalIdentifier) =>
                flatObjectPermissionMaps.byUniversalIdentifier[
                  universalIdentifier
                ],
            )
            .filter(isDefined)
            .map((objectPermission) => [
              objectPermission.objectMetadataUniversalIdentifier,
              objectPermission,
            ]),
        );

        return objectMetadataUniversalIdentifiers.map(
          (objectMetadataUniversalIdentifier) => ({
            flatRole,
            objectMetadataUniversalIdentifier,
            objectPermission: objectPermissionByObjectUniversalIdentifier.get(
              objectMetadataUniversalIdentifier,
            ),
          }),
        );
      });
  }

  private getOrCreateOperations({
    operationsByApplication,
    applicationUniversalIdentifier,
  }: {
    operationsByApplication: Map<string, ObjectPermissionOperations>;
    applicationUniversalIdentifier: string;
  }): ObjectPermissionOperations {
    const operations = operationsByApplication.get(
      applicationUniversalIdentifier,
    ) ?? {
      flatEntityToCreate: [],
      flatEntityToUpdate: [],
      flatEntityToDelete: [],
    };

    operationsByApplication.set(applicationUniversalIdentifier, operations);

    return operations;
  }

  private async runOperationsOrThrow({
    workspaceId,
    operationsByApplication,
    isDryRun,
  }: {
    workspaceId: string;
    operationsByApplication: Map<string, ObjectPermissionOperations>;
    isDryRun: boolean;
  }): Promise<void> {
    for (const [
      applicationUniversalIdentifier,
      operations,
    ] of operationsByApplication) {
      this.logger.log(
        `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: chat object permissions of application ${applicationUniversalIdentifier}: ${operations.flatEntityToCreate.length} to create, ${operations.flatEntityToUpdate.length} to update`,
      );

      if (isDryRun) {
        continue;
      }

      const migrationArgs = {
        workspaceId,
        isSystemBuild: true,
        applicationUniversalIdentifier,
        allFlatEntityOperationByMetadataName: { objectPermission: operations },
      };
      const result = await this.runMigration(migrationArgs);

      if (result.status === 'fail') {
        throw new WorkspaceMigrationBuilderException(
          result,
          `Failed to revoke role wide access to chats for workspace ${workspaceId}`,
        );
      }
    }
  }

  private runMigration(
    migrationArgs: Parameters<
      WorkspaceMigrationValidateBuildAndRunService['validateBuildAndRunWorkspaceMigration']
    >[0],
  ) {
    if (
      migrationArgs.applicationUniversalIdentifier ===
      TWENTY_STANDARD_APPLICATION_UNIVERSAL_IDENTIFIER
    ) {
      return this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunLegacyWorkspaceMigration(
        migrationArgs,
      );
    }

    return this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
      migrationArgs,
    );
  }
}
