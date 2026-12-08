/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import {
  type ShareableMetadataInput,
  type MetadataSharingDTO,
} from 'src/engine/permissions/metadata-share/dtos/metadata-sharing.dto';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import {
  MetadataShareException,
  MetadataShareExceptionCode,
} from 'src/engine/permissions/metadata-share/metadata-share.exception';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

type MetadataSharingArgs = {
  metadata: ShareableMetadataInput;
  authContext: UserWorkspaceAuthContext;
};

type SharedWithPrincipalArgs = {
  sharedWithUserWorkspaceId?: string | null;
  sharedWithRoleId?: string | null;
};

type MetadataShareArgs = MetadataSharingArgs & SharedWithPrincipalArgs;

type MetadataSharePrincipal = { userWorkspaceId: string } | { roleId: string };

type SharedWithColumns =
  | { sharedWithUserWorkspaceId: string }
  | { sharedWithRoleId: string };

@Injectable()
export class MetadataSharingService {
  constructor(
    @InjectWorkspaceScopedRepository(MetadataShareEntity)
    private readonly metadataShareRepository: WorkspaceScopedRepository<MetadataShareEntity>,
    @InjectWorkspaceScopedRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: WorkspaceScopedRepository<UserWorkspaceEntity>,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async findMetadataSharing({
    metadata,
    authContext,
  }: MetadataSharingArgs): Promise<MetadataSharingDTO> {
    await this.findManageableMetadataOrThrow({ metadata, authContext });

    return this.findSharesOfMetadata({
      metadata,
      workspaceId: authContext.workspace.id,
    });
  }

  async setMetadataShare({
    metadata,
    authContext,
    ...sharedWithPrincipalArgs
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;
    const sharedWithPrincipal = this.getSharedWithPrincipalOrThrow(
      sharedWithPrincipalArgs,
    );
    const manageableMetadata = await this.findManageableMetadataOrThrow({
      metadata,
      authContext,
    });

    if (!manageableMetadata.isPrivate) {
      throw new MetadataShareException(
        `${metadata.metadataName} ${metadata.metadataId} is not private`,
        MetadataShareExceptionCode.METADATA_NOT_PRIVATE,
      );
    }

    await this.assertSharedWithPrincipalIsValidOrThrow({
      sharedWithPrincipal,
      workspaceId,
      callerUserWorkspaceId: authContext.userWorkspaceId,
    });

    await this.metadataShareRepository.upsert(
      workspaceId,
      {
        metadataName: metadata.metadataName,
        metadataId: metadata.metadataId,
        ...this.getSharedWithColumns(sharedWithPrincipal),
        applicationId: authContext.workspace.workspaceCustomApplicationId,
        createdByUserWorkspaceId: authContext.userWorkspaceId,
      },
      {
        conflictPaths: [
          'workspaceId',
          'metadataName',
          'metadataId',
          'roleId' in sharedWithPrincipal
            ? 'sharedWithRoleId'
            : 'sharedWithUserWorkspaceId',
        ],
        skipUpdateIfNoValuesChanged: true,
      },
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'metadataShareMaps',
    ]);

    return this.findSharesOfMetadata({ metadata, workspaceId });
  }

  async removeMetadataShare({
    metadata,
    authContext,
    ...sharedWithPrincipalArgs
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;
    const sharedWithPrincipal = this.getSharedWithPrincipalOrThrow(
      sharedWithPrincipalArgs,
    );

    await this.findManageableMetadataOrThrow({ metadata, authContext });

    await this.metadataShareRepository.delete(workspaceId, {
      metadataName: metadata.metadataName,
      metadataId: metadata.metadataId,
      ...this.getSharedWithColumns(sharedWithPrincipal),
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'metadataShareMaps',
    ]);

    return this.findSharesOfMetadata({ metadata, workspaceId });
  }

  private async findManageableMetadataOrThrow({
    metadata,
    authContext,
  }: MetadataSharingArgs): Promise<PrivatableEntity> {
    const shareableMetadata = await this.findShareableMetadata({
      metadata,
      workspaceId: authContext.workspace.id,
    });

    if (
      !isDefined(shareableMetadata) ||
      shareableMetadata.createdByUserWorkspaceId !== authContext.userWorkspaceId
    ) {
      throw new MetadataShareException(
        `${metadata.metadataName} ${metadata.metadataId} not found`,
        MetadataShareExceptionCode.METADATA_NOT_FOUND,
      );
    }

    return shareableMetadata;
  }

  private async findShareableMetadata({
    metadata,
    workspaceId,
  }: {
    metadata: ShareableMetadataInput;
    workspaceId: string;
  }): Promise<PrivatableEntity | undefined> {
    switch (metadata.metadataName) {
      case ShareableMetadataName.WORKFLOW: {
        const { flatWorkflowMaps } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatWorkflowMaps',
          ]);

        return findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: metadata.metadataId,
          flatEntityMaps: flatWorkflowMaps,
        });
      }
      default:
        return assertUnreachable(metadata.metadataName);
    }
  }

  private getSharedWithPrincipalOrThrow({
    sharedWithUserWorkspaceId,
    sharedWithRoleId,
  }: SharedWithPrincipalArgs): MetadataSharePrincipal {
    if (isDefined(sharedWithUserWorkspaceId) && !isDefined(sharedWithRoleId)) {
      return { userWorkspaceId: sharedWithUserWorkspaceId };
    }

    if (isDefined(sharedWithRoleId) && !isDefined(sharedWithUserWorkspaceId)) {
      return { roleId: sharedWithRoleId };
    }

    throw new MetadataShareException(
      'Exactly one of sharedWithUserWorkspaceId and sharedWithRoleId is required',
      MetadataShareExceptionCode.INVALID_SHARED_WITH_PRINCIPAL,
    );
  }

  private getSharedWithColumns(
    sharedWithPrincipal: MetadataSharePrincipal,
  ): SharedWithColumns {
    if ('roleId' in sharedWithPrincipal) {
      return { sharedWithRoleId: sharedWithPrincipal.roleId };
    }

    return { sharedWithUserWorkspaceId: sharedWithPrincipal.userWorkspaceId };
  }

  private async assertSharedWithPrincipalIsValidOrThrow({
    sharedWithPrincipal,
    workspaceId,
    callerUserWorkspaceId,
  }: {
    sharedWithPrincipal: MetadataSharePrincipal;
    workspaceId: string;
    callerUserWorkspaceId: string;
  }): Promise<void> {
    if ('roleId' in sharedWithPrincipal) {
      const { flatRoleMaps } = await this.workspaceCacheService.getOrRecompute(
        workspaceId,
        ['flatRoleMaps'],
      );

      const flatRole = findFlatEntityByIdInFlatEntityMaps({
        flatEntityId: sharedWithPrincipal.roleId,
        flatEntityMaps: flatRoleMaps,
      });

      if (!isDefined(flatRole) || !flatRole.canBeAssignedToUsers) {
        throw new MetadataShareException(
          `Role ${sharedWithPrincipal.roleId} is not a member role of the workspace`,
          MetadataShareExceptionCode.INVALID_SHARED_WITH_PRINCIPAL,
        );
      }

      return;
    }

    const isAnotherMember =
      sharedWithPrincipal.userWorkspaceId !== callerUserWorkspaceId &&
      (await this.userWorkspaceRepository.existsBy(workspaceId, {
        id: sharedWithPrincipal.userWorkspaceId,
      }));

    if (!isAnotherMember) {
      throw new MetadataShareException(
        `User workspace ${sharedWithPrincipal.userWorkspaceId} is not another member of the workspace`,
        MetadataShareExceptionCode.INVALID_SHARED_WITH_PRINCIPAL,
      );
    }
  }

  private async findSharesOfMetadata({
    metadata,
    workspaceId,
  }: {
    metadata: ShareableMetadataInput;
    workspaceId: string;
  }): Promise<MetadataSharingDTO> {
    const metadataShares = await this.metadataShareRepository.find(
      workspaceId,
      {
        where: {
          metadataName: metadata.metadataName,
          metadataId: metadata.metadataId,
        },
        order: { createdAt: 'ASC' },
      },
    );

    return {
      shares: metadataShares.map(
        ({ id, sharedWithUserWorkspaceId, sharedWithRoleId, createdAt }) => ({
          id,
          sharedWithUserWorkspaceId,
          sharedWithRoleId,
          createdAt,
        }),
      ),
    };
  }
}
