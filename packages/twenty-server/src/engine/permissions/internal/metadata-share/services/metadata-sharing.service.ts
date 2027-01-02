/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import { getRolePermissionFlagUniversalIdentifier } from 'twenty-shared/application';
import { RecordSharePrincipalType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { CacheLockService } from 'src/engine/core-modules/cache-lock/cache-lock.service';
import { NotFoundError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { ALL_MANY_TO_ONE_METADATA_RELATIONS } from 'src/engine/metadata-modules/flat-entity/constant/all-many-to-one-metadata-relations.constant';
import { getMetadataFlatEntityMapsKey } from 'src/engine/metadata-modules/flat-entity/utils/get-metadata-flat-entity-maps-key.util';
import { getRolePermissionFlagItemUniversalIdentifier } from 'src/engine/metadata-modules/role-permission-flag/utils/get-role-permission-flag-item-universal-identifier.util';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type FlatRolePermissionFlag } from 'src/engine/metadata-modules/flat-role-permission-flag/types/flat-role-permission-flag.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import { ChannelVisibilityRuleSyncService } from 'src/engine/permissions/channel-visibility/services/channel-visibility-rule-sync.service';
import { SHARE_PERMISSION_FLAG_BY_SHAREABLE_METADATA_NAME } from 'src/engine/permissions/internal/metadata-share/constants/share-permission-flag-by-shareable-metadata-name.constant';
import {
  type MetadataSharingDTO,
  type ShareableMetadataInput,
} from 'src/engine/permissions/internal/metadata-share/dtos/metadata-sharing.dto';
import { type SharedItemDTO } from 'src/engine/permissions/internal/metadata-share/dtos/shared-item.dto';
import { type FlatShareableMetadata } from 'src/engine/permissions/internal/metadata-share/types/flat-shareable-metadata.type';
import { buildMetadataShares } from 'src/engine/permissions/internal/metadata-share/utils/build-metadata-shares.util';
import { buildSharedItems } from 'src/engine/permissions/internal/metadata-share/utils/build-shared-items.util';
import { getMetadataSharePermissionFlagUniversalIdentifiers } from 'src/engine/permissions/internal/metadata-share/utils/get-metadata-share-permission-flag-universal-identifiers.util';
import { type RecordSharePrincipalInput } from 'src/engine/permissions/record-share/dtos/record-sharing.dto';
import { assertRecordSharePrincipalExistsOrThrow } from 'src/engine/permissions/internal/record-share/utils/assert-record-share-principal-exists-or-throw.util';
import { resolveRecordSharePrincipalOrThrow } from 'src/engine/permissions/internal/record-share/utils/resolve-record-share-principal-or-throw.util';
import { resolveRecordSharePrincipalRoleIds } from 'src/engine/permissions/internal/record-share/utils/resolve-record-share-principal-role-ids.util';
import { resolveRecordSharePrincipalUserWorkspaceId } from 'src/engine/permissions/internal/record-share/utils/resolve-record-share-principal-user-workspace-id.util';
import { type MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { findPrincipalBaseAccessFlatRole } from 'src/engine/permissions/principal-base-access-role/utils/find-principal-base-access-flat-role.util';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { WorkspaceMigrationBuilderException } from 'src/engine/workspace-manager/workspace-migration/exceptions/workspace-migration-builder-exception';
import { WorkspaceMigrationValidateBuildAndRunService } from 'src/engine/workspace-manager/workspace-migration/services/workspace-migration-validate-build-and-run-service';
import { type UniversalFlatRolePermissionFlag } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-role-permission-flag.type';

type MetadataSharingArgs = {
  metadata: ShareableMetadataInput;
  authContext: UserWorkspaceAuthContext;
};

type MetadataShareArgs = MetadataSharingArgs & {
  principal: RecordSharePrincipalInput;
};

type ReplacePermissionFlagsArgs = {
  metadata: ShareableMetadataInput;
  flatMetadata: FlatShareableMetadata;
  flatRole: FlatRole;
  workspaceId: string;
  permissionFlagUniversalIdentifiers: string[];
};

@Injectable()
export class MetadataSharingService {
  constructor(
    private readonly applicationService: ApplicationService,
    private readonly cacheLockService: CacheLockService,
    private readonly channelVisibilityRuleSyncService: ChannelVisibilityRuleSyncService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly workspaceCacheService: WorkspaceCacheService,
    private readonly workspaceMigrationValidateBuildAndRunService: WorkspaceMigrationValidateBuildAndRunService,
  ) {}

  async findMetadataSharing({
    metadata,
    authContext,
  }: MetadataSharingArgs): Promise<MetadataSharingDTO> {
    const flatMetadata = await this.findManageableMetadataOrThrow({
      metadata,
      authContext,
    });

    return this.findSharesOfMetadata({
      metadata,
      flatMetadata,
      workspaceId: authContext.workspace.id,
    });
  }

  async findSharedItems({
    principal,
    authContext,
  }: Pick<MetadataShareArgs, 'principal' | 'authContext'>): Promise<
    SharedItemDTO[]
  > {
    const {
      flatRolePermissionFlagMaps,
      flatRoleMaps,
      flatRoleTargetMaps,
      flatWorkspaceMemberMaps,
      roleIdsByTarget,
      ...flatShareableMetadataMapsByKey
    } = await this.workspaceCacheService.getOrRecompute(
      authContext.workspace.id,
      [
        'flatRolePermissionFlagMaps',
        'flatRoleMaps',
        'flatRoleTargetMaps',
        'flatWorkspaceMemberMaps',
        'roleIdsByTarget',
        'flatWorkflowMaps',
        'flatAgentMaps',
        'flatViewMaps',
        'flatPageLayoutMaps',
      ],
    );
    const roleIds = resolveRecordSharePrincipalRoleIds({
      principals: [resolveRecordSharePrincipalOrThrow(principal)],
      flatWorkspaceMemberMaps,
      roleIdsByTarget,
    }).flat();
    const flatRolePermissionFlags = Object.values(
      flatRolePermissionFlagMaps.byUniversalIdentifier,
    )
      .filter(isDefined)
      .filter(({ roleId }) => roleIds.includes(roleId));

    return Object.values(ShareableMetadataName).flatMap((metadataName) =>
      buildSharedItems({
        metadataName,
        flatShareableMetadataMaps:
          flatShareableMetadataMapsByKey[
            getMetadataFlatEntityMapsKey(metadataName)
          ],
        flatRolePermissionFlags,
        flatRoleMaps,
        flatRoleTargetMaps,
        flatWorkspaceMemberMaps,
      }),
    );
  }

  async setMetadataShare({
    metadata,
    authContext,
    principal,
    accessLevel,
  }: MetadataShareArgs & {
    accessLevel: MetadataShareAccessLevel;
  }): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;
    const flatMetadata = await this.findManageableMetadataOrThrow({
      metadata,
      authContext,
    });

    await this.assertCanShareOrThrow({
      metadataName: metadata.metadataName,
      authContext,
    });

    const permissionFlagUniversalIdentifiers =
      getMetadataSharePermissionFlagUniversalIdentifiers({
        metadataName: metadata.metadataName,
        accessLevel,
      });

    if (!isDefined(permissionFlagUniversalIdentifiers)) {
      throw new RecordShareException(
        `A ${metadata.metadataName} cannot be shared as ${accessLevel}`,
        RecordShareExceptionCode.INVALID_SHARE_WITH,
        { userFriendlyMessage: msg`This access level is not available.` },
      );
    }

    const flatRole =
      (await this.findSharedFlatRole({ principal, authContext })) ??
      (await this.createSharedFlatRoleOrThrow({ principal, authContext }));

    await this.replacePermissionFlagsOnMetadata({
      metadata,
      flatMetadata,
      flatRole,
      workspaceId,
      permissionFlagUniversalIdentifiers,
    });

    return this.findSharesOfMetadata({ metadata, flatMetadata, workspaceId });
  }

  async removeMetadataShare({
    metadata,
    authContext,
    principal,
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;
    const flatMetadata = await this.findManageableMetadataOrThrow({
      metadata,
      authContext,
    });
    const flatRole = await this.findSharedFlatRole({ principal, authContext });

    if (isDefined(flatRole)) {
      await this.replacePermissionFlagsOnMetadata({
        metadata,
        flatMetadata,
        flatRole,
        workspaceId,
        permissionFlagUniversalIdentifiers: [],
      });
    }

    return this.findSharesOfMetadata({ metadata, flatMetadata, workspaceId });
  }

  private async assertCanShareOrThrow({
    metadataName,
    authContext,
  }: Pick<ShareableMetadataInput, 'metadataName'> &
    Pick<MetadataSharingArgs, 'authContext'>): Promise<void> {
    const permissionFlag =
      SHARE_PERMISSION_FLAG_BY_SHAREABLE_METADATA_NAME[metadataName];

    if (
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag,
      }))
    ) {
      throw buildPermissionFlagDeniedException();
    }
  }

  private async findManageableMetadataOrThrow({
    metadata,
    authContext,
  }: MetadataSharingArgs): Promise<FlatShareableMetadata> {
    const flatMetadata = await this.findShareableMetadata({
      metadata,
      workspaceId: authContext.workspace.id,
    });

    if (
      !isDefined(flatMetadata) ||
      flatMetadata.createdByUserWorkspaceId !== authContext.userWorkspaceId
    ) {
      throw new NotFoundError(
        `${metadata.metadataName} ${metadata.metadataId} not found`,
        { userFriendlyMessage: msg`Not found.` },
      );
    }

    return flatMetadata;
  }

  private async findShareableMetadata({
    metadata,
    workspaceId,
  }: {
    metadata: ShareableMetadataInput;
    workspaceId: string;
  }): Promise<FlatShareableMetadata | undefined> {
    const flatEntityMapsKey = getMetadataFlatEntityMapsKey(
      metadata.metadataName,
    );
    const { [flatEntityMapsKey]: flatEntityMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        flatEntityMapsKey,
      ]);

    return findFlatEntityByIdInFlatEntityMaps<FlatShareableMetadata>({
      flatEntityId: metadata.metadataId,
      flatEntityMaps,
    });
  }

  private async findSharedFlatRole({
    principal: principalInput,
    authContext,
  }: Pick<MetadataShareArgs, 'principal' | 'authContext'>): Promise<
    FlatRole | undefined
  > {
    const principal = resolveRecordSharePrincipalOrThrow(principalInput);
    const { flatWorkspaceMemberMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(
        authContext.workspace.id,
        ['flatWorkspaceMemberMaps', 'flatRoleMaps'],
      );

    assertRecordSharePrincipalExistsOrThrow({
      principal,
      flatWorkspaceMemberMaps,
      flatRoleMaps,
    });

    if (principal.principalType === RecordSharePrincipalType.ROLE) {
      const flatRole = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: principal.principalId,
        flatEntityMaps: flatRoleMaps,
      });

      if (!flatRole?.canBeAssignedToUsers) {
        throw new RecordShareException(
          `Role ${principal.principalId} cannot be held by a member`,
          RecordShareExceptionCode.INVALID_SHARE_WITH,
          { userFriendlyMessage: msg`No member can have this role.` },
        );
      }

      return flatRole;
    }

    const userWorkspaceId = resolveRecordSharePrincipalUserWorkspaceId({
      principal,
      flatWorkspaceMemberMaps,
    });

    if (!isDefined(userWorkspaceId)) {
      throw new RecordShareException(
        `Workspace member ${principal.principalId} has no user workspace`,
        RecordShareExceptionCode.INVALID_SHARE_WITH,
      );
    }

    if (userWorkspaceId === authContext.userWorkspaceId) {
      throw new RecordShareException(
        'Metadata cannot be shared with its creator',
        RecordShareExceptionCode.INVALID_SHARE_WITH,
        { userFriendlyMessage: msg`It is already yours.` },
      );
    }

    return findPrincipalBaseAccessFlatRole({
      flatRoleMaps,
      principal: { type: 'userWorkspace', userWorkspaceId },
      workspaceCustomApplicationId:
        authContext.workspace.workspaceCustomApplicationId,
    });
  }

  private async createSharedFlatRoleOrThrow({
    principal,
    authContext,
  }: Pick<MetadataShareArgs, 'principal' | 'authContext'>): Promise<FlatRole> {
    await this.channelVisibilityRuleSyncService.syncWorkspace(
      authContext.workspace.id,
    );

    const flatRole = await this.findSharedFlatRole({ principal, authContext });

    if (!isDefined(flatRole)) {
      throw new RecordShareException(
        `Workspace member ${principal.workspaceMemberId} has no individual role`,
        RecordShareExceptionCode.INVALID_SHARE_WITH,
      );
    }

    return flatRole;
  }

  // Two overlapping changes would otherwise leave a mix of both access levels
  private async replacePermissionFlagsOnMetadata(
    args: ReplacePermissionFlagsArgs,
  ): Promise<void> {
    await this.cacheLockService.withLock(
      () => this.replacePermissionFlagsOnMetadataWithLock(args),
      `metadata-share:${args.workspaceId}:${args.metadata.metadataId}`,
    );
  }

  private async replacePermissionFlagsOnMetadataWithLock({
    metadata,
    flatMetadata,
    flatRole,
    workspaceId,
    permissionFlagUniversalIdentifiers,
  }: ReplacePermissionFlagsArgs): Promise<void> {
    const [
      { workspaceCustomFlatApplication },
      flatRolePermissionFlagsOnMetadata,
    ] = await Promise.all([
      this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId },
      ),
      this.findFlatRolePermissionFlagsOnMetadata({ flatMetadata, workspaceId }),
    ]);
    const existingFlatRolePermissionFlags =
      flatRolePermissionFlagsOnMetadata.filter(
        ({ roleId }) => roleId === flatRole.id,
      );
    const flatEntityToDelete = existingFlatRolePermissionFlags.filter(
      ({ permissionFlagUniversalIdentifier }) =>
        !permissionFlagUniversalIdentifiers.includes(
          permissionFlagUniversalIdentifier,
        ),
    );
    const { universalForeignKey: itemUniversalForeignKey } =
      ALL_MANY_TO_ONE_METADATA_RELATIONS.rolePermissionFlag[
        metadata.metadataName
      ];
    const now = new Date().toISOString();
    const flatEntityToCreate = permissionFlagUniversalIdentifiers
      .filter(
        (permissionFlagUniversalIdentifier) =>
          !existingFlatRolePermissionFlags.some(
            (flatRolePermissionFlag) =>
              flatRolePermissionFlag.permissionFlagUniversalIdentifier ===
              permissionFlagUniversalIdentifier,
          ),
      )
      .map(
        (
          permissionFlagUniversalIdentifier,
        ): UniversalFlatRolePermissionFlag & { id: string } => ({
          id: v7(),
          universalIdentifier: getRolePermissionFlagUniversalIdentifier({
            applicationUniversalIdentifier:
              workspaceCustomFlatApplication.universalIdentifier,
            roleUniversalIdentifier: flatRole.universalIdentifier,
            permissionFlagUniversalIdentifier,
            itemUniversalIdentifier: flatMetadata.universalIdentifier,
          }),
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          roleUniversalIdentifier: flatRole.universalIdentifier,
          permissionFlagUniversalIdentifier,
          scope: 'ONE_ITEM',
          workflowUniversalIdentifier: null,
          inboxChannelUniversalIdentifier: null,
          agentUniversalIdentifier: null,
          viewUniversalIdentifier: null,
          pageLayoutUniversalIdentifier: null,
          [itemUniversalForeignKey]: flatMetadata.universalIdentifier,
          createdAt: now,
          updatedAt: now,
        }),
      );

    if (flatEntityToCreate.length === 0 && flatEntityToDelete.length === 0) {
      return;
    }

    const result =
      await this.workspaceMigrationValidateBuildAndRunService.validateBuildAndRunWorkspaceMigration(
        {
          workspaceId,
          isSystemBuild: true,
          applicationUniversalIdentifier:
            workspaceCustomFlatApplication.universalIdentifier,
          allFlatEntityOperationByMetadataName: {
            rolePermissionFlag: {
              flatEntityToCreate,
              flatEntityToDelete,
              flatEntityToUpdate: [],
            },
          },
        },
      );

    if (result.status === 'fail') {
      throw new WorkspaceMigrationBuilderException(
        result,
        'Validation errors occurred while sharing metadata',
      );
    }
  }

  private async findFlatRolePermissionFlagsOnMetadata({
    flatMetadata,
    workspaceId,
  }: {
    flatMetadata: FlatShareableMetadata;
    workspaceId: string;
  }): Promise<FlatRolePermissionFlag[]> {
    const { flatRolePermissionFlagMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRolePermissionFlagMaps',
      ]);

    return Object.values(flatRolePermissionFlagMaps.byUniversalIdentifier)
      .filter(isDefined)
      .filter(
        (flatRolePermissionFlag) =>
          getRolePermissionFlagItemUniversalIdentifier(
            flatRolePermissionFlag,
          ) === flatMetadata.universalIdentifier,
      );
  }

  private async findSharesOfMetadata({
    metadata,
    flatMetadata,
    workspaceId,
  }: {
    metadata: ShareableMetadataInput;
    flatMetadata: FlatShareableMetadata;
    workspaceId: string;
  }): Promise<MetadataSharingDTO> {
    const [
      flatRolePermissionFlags,
      { flatRoleMaps, flatRoleTargetMaps, flatWorkspaceMemberMaps },
    ] = await Promise.all([
      this.findFlatRolePermissionFlagsOnMetadata({ flatMetadata, workspaceId }),
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatRoleMaps',
        'flatRoleTargetMaps',
        'flatWorkspaceMemberMaps',
      ]),
    ]);

    return {
      roles: Object.values(flatRoleMaps.byUniversalIdentifier)
        .filter(isDefined)
        .filter(({ canBeAssignedToUsers }) => canBeAssignedToUsers)
        .map(({ id, label }) => ({ id, label })),
      shares: buildMetadataShares({
        metadataName: metadata.metadataName,
        flatRolePermissionFlags,
        flatRoleMaps,
        flatRoleTargetMaps,
        flatWorkspaceMemberMaps,
      }),
    };
  }
}
