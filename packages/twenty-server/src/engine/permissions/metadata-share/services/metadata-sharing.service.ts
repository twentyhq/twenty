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

type MetadataShareArgs = MetadataSharingArgs & {
  sharedWithUserWorkspaceId: string;
};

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
    sharedWithUserWorkspaceId,
    authContext,
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;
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

    await this.assertIsAnotherMemberOrThrow({
      sharedWithUserWorkspaceId,
      authContext,
    });

    await this.metadataShareRepository.upsert(
      workspaceId,
      {
        metadataName: metadata.metadataName,
        metadataId: metadata.metadataId,
        sharedWithUserWorkspaceId,
        applicationId: authContext.workspace.workspaceCustomApplicationId,
        createdByUserWorkspaceId: authContext.userWorkspaceId,
      },
      {
        conflictPaths: [
          'workspaceId',
          'metadataName',
          'metadataId',
          'sharedWithUserWorkspaceId',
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
    sharedWithUserWorkspaceId,
    authContext,
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;

    await this.findManageableMetadataOrThrow({ metadata, authContext });

    await this.metadataShareRepository.delete(workspaceId, {
      metadataName: metadata.metadataName,
      metadataId: metadata.metadataId,
      sharedWithUserWorkspaceId,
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

  private async assertIsAnotherMemberOrThrow({
    sharedWithUserWorkspaceId,
    authContext,
  }: Omit<MetadataShareArgs, 'metadata'>): Promise<void> {
    const isAnotherMember =
      sharedWithUserWorkspaceId !== authContext.userWorkspaceId &&
      (await this.userWorkspaceRepository.existsBy(authContext.workspace.id, {
        id: sharedWithUserWorkspaceId,
      }));

    if (!isAnotherMember) {
      throw new MetadataShareException(
        `User workspace ${sharedWithUserWorkspaceId} is not another member of the workspace`,
        MetadataShareExceptionCode.INVALID_SHARED_WITH_USER_WORKSPACE,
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
        ({ id, sharedWithUserWorkspaceId, createdAt }) => ({
          id,
          sharedWithUserWorkspaceId,
          createdAt,
        }),
      ),
    };
  }
}
