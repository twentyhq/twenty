import { Injectable, Logger } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { buildUniversalFlatObjectPermission } from 'src/engine/metadata-modules/flat-object-permission/utils/build-universal-flat-object-permission.util';
import { INBOX_OBJECT_UNIVERSAL_IDENTIFIERS } from 'src/engine/permissions/internal/inbox-thread-access/constants/inbox-object-universal-identifiers.constant';
import { hasObjectPermissionGrants } from 'src/engine/permissions/internal/role-wide-access/utils/has-object-permission-grants.util';
import { findUserRolesObjectPermissions } from 'src/engine/permissions/internal/role-wide-access/utils/find-user-roles-object-permissions.util';
import { runRoleWideAccessMigrationOrThrow } from 'src/engine/permissions/internal/role-wide-access/utils/run-role-wide-access-migration-or-throw.util';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatObjectPermission } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-object-permission.type';

type ObjectPermissionOperations = {
  flatEntityToCreate: (UniversalFlatObjectPermission & { id: string })[];
  flatEntityToUpdate: UniversalFlatObjectPermission[];
  flatEntityToDelete: [];
};

const REVOKED_RECORDS_PERMISSIONS = {
  canReadObjectRecords: false,
  canUpdateObjectRecords: false,
  canSoftDeleteObjectRecords: false,
  canDestroyObjectRecords: false,
};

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
    const roleObjectPermissions = findUserRolesObjectPermissions({
      objectUniversalIdentifiers: INBOX_OBJECT_UNIVERSAL_IDENTIFIERS,
      ...(await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatObjectPermissionMaps',
        'flatObjectMetadataMaps',
      ])),
    });
    const operationsByApplication = new Map<
      string,
      ObjectPermissionOperations
    >();
    const getOperations = (applicationUniversalIdentifier: string) => {
      const operations = operationsByApplication.get(
        applicationUniversalIdentifier,
      ) ?? {
        flatEntityToCreate: [],
        flatEntityToUpdate: [],
        flatEntityToDelete: [],
      };

      operationsByApplication.set(applicationUniversalIdentifier, operations);

      return operations;
    };

    for (const {
      flatRole,
      objectMetadataUniversalIdentifier,
      objectPermission,
    } of roleObjectPermissions) {
      if (!isDefined(objectPermission)) {
        const { applicationUniversalIdentifier } = flatRole;

        getOperations(applicationUniversalIdentifier).flatEntityToCreate.push(
          buildUniversalFlatObjectPermission({
            applicationUniversalIdentifier,
            roleUniversalIdentifier: flatRole.universalIdentifier,
            objectMetadataUniversalIdentifier,
            grants: {
              ...REVOKED_RECORDS_PERMISSIONS,
              canCreateObjectRecords: flatRole.canCreateAllObjectRecords,
            },
            now,
          }),
        );

        continue;
      }

      if (
        hasObjectPermissionGrants({
          objectPermission,
          grants: REVOKED_RECORDS_PERMISSIONS,
        })
      ) {
        continue;
      }

      this.logger.warn(
        `Workspace ${workspaceId}: role ${flatRole.label} has its own permissions on chat object ${objectMetadataUniversalIdentifier}, which are replaced`,
      );
      getOperations(
        objectPermission.applicationUniversalIdentifier,
      ).flatEntityToUpdate.push({
        ...objectPermission,
        ...REVOKED_RECORDS_PERMISSIONS,
        updatedAt: now,
      });
    }

    for (const [
      applicationUniversalIdentifier,
      objectPermission,
    ] of operationsByApplication) {
      this.logger.log(
        `${isDryRun ? '[DRY RUN] ' : ''}Workspace ${workspaceId}: chat object permissions of application ${applicationUniversalIdentifier}: ${objectPermission.flatEntityToCreate.length} to create, ${objectPermission.flatEntityToUpdate.length} to update`,
      );

      if (isDryRun) {
        continue;
      }

      await runRoleWideAccessMigrationOrThrow({
        workspaceMigrationValidateBuildAndRunService:
          this.workspaceMigrationValidateBuildAndRunService,
        workspaceId,
        applicationUniversalIdentifier,
        allFlatEntityOperationByMetadataName: { objectPermission },
        failureMessage: 'Failed to revoke role wide access to chats',
      });
    }
  }
}
