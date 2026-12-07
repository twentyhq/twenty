/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { MetadataSharePrincipalType } from 'src/engine/core-modules/metadata-share/enums/metadata-share-principal-type.enum';
import { MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';
import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import {
  type MetadataSharePrincipalInput,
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
  principal: MetadataSharePrincipalInput;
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
    principal,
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

    await this.assertPrincipalIsAnotherMemberOrThrow({
      principal,
      authContext,
    });

    await this.metadataShareRepository.upsert(
      workspaceId,
      {
        metadataName: metadata.metadataName,
        metadataId: metadata.metadataId,
        principalType: principal.principalType,
        principalId: principal.principalId,
        createdByUserWorkspaceId: authContext.userWorkspaceId,
      },
      {
        conflictPaths: [
          'workspaceId',
          'metadataName',
          'metadataId',
          'principalType',
          'principalId',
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
    principal,
    authContext,
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;

    await this.findManageableMetadataOrThrow({ metadata, authContext });

    await this.metadataShareRepository.delete(workspaceId, {
      metadataName: metadata.metadataName,
      metadataId: metadata.metadataId,
      principalType: principal.principalType,
      principalId: principal.principalId,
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

  private async assertPrincipalIsAnotherMemberOrThrow({
    principal,
    authContext,
  }: Omit<MetadataShareArgs, 'metadata'>): Promise<void> {
    switch (principal.principalType) {
      case MetadataSharePrincipalType.USER_WORKSPACE: {
        const isAnotherMember =
          principal.principalId !== authContext.userWorkspaceId &&
          (await this.userWorkspaceRepository.existsBy(
            authContext.workspace.id,
            { id: principal.principalId },
          ));

        if (!isAnotherMember) {
          throw new MetadataShareException(
            `User workspace ${principal.principalId} is not another member of the workspace`,
            MetadataShareExceptionCode.INVALID_PRINCIPAL,
          );
        }

        return;
      }
      default:
        return assertUnreachable(principal.principalType);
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
        ({ id, principalType, principalId, createdAt }) => ({
          id,
          principalType,
          principalId,
          createdAt,
        }),
      ),
    };
  }
}
