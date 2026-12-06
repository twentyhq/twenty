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
  type MetadataShareTargetInput,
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
  target: MetadataShareTargetInput;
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
    target,
    authContext,
  }: MetadataSharingArgs): Promise<MetadataSharingDTO> {
    await this.findManageableTargetOrThrow({ target, authContext });

    return this.findSharesOfTarget({
      target,
      workspaceId: authContext.workspace.id,
    });
  }

  async setMetadataShare({
    target,
    principal,
    authContext,
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;
    const manageableTarget = await this.findManageableTargetOrThrow({
      target,
      authContext,
    });

    if (!manageableTarget.isPrivate) {
      throw new MetadataShareException(
        `${target.metadataName} ${target.entityId} is not private`,
        MetadataShareExceptionCode.TARGET_NOT_PRIVATE,
      );
    }

    await this.assertPrincipalIsAnotherMemberOrThrow({
      principal,
      authContext,
    });

    await this.metadataShareRepository.upsert(
      workspaceId,
      {
        metadataName: target.metadataName,
        entityId: target.entityId,
        principalType: principal.principalType,
        principalId: principal.principalId,
        createdByUserWorkspaceId: authContext.userWorkspaceId,
      },
      {
        conflictPaths: [
          'workspaceId',
          'metadataName',
          'entityId',
          'principalType',
          'principalId',
        ],
        skipUpdateIfNoValuesChanged: true,
      },
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'metadataShareMaps',
    ]);

    return this.findSharesOfTarget({ target, workspaceId });
  }

  async removeMetadataShare({
    target,
    principal,
    authContext,
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;

    await this.findManageableTargetOrThrow({ target, authContext });

    await this.metadataShareRepository.delete(workspaceId, {
      metadataName: target.metadataName,
      entityId: target.entityId,
      principalType: principal.principalType,
      principalId: principal.principalId,
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'metadataShareMaps',
    ]);

    return this.findSharesOfTarget({ target, workspaceId });
  }

  private async findManageableTargetOrThrow({
    target,
    authContext,
  }: MetadataSharingArgs): Promise<PrivatableEntity> {
    const shareableEntity = await this.findShareableEntity({
      target,
      workspaceId: authContext.workspace.id,
    });

    if (
      !isDefined(shareableEntity) ||
      shareableEntity.createdByUserWorkspaceId !== authContext.userWorkspaceId
    ) {
      throw new MetadataShareException(
        `${target.metadataName} ${target.entityId} not found`,
        MetadataShareExceptionCode.TARGET_NOT_FOUND,
      );
    }

    return shareableEntity;
  }

  private async findShareableEntity({
    target,
    workspaceId,
  }: {
    target: MetadataShareTargetInput;
    workspaceId: string;
  }): Promise<PrivatableEntity | undefined> {
    switch (target.metadataName) {
      case ShareableMetadataName.WORKFLOW: {
        const { flatWorkflowMaps } =
          await this.workspaceCacheService.getOrRecompute(workspaceId, [
            'flatWorkflowMaps',
          ]);

        return findFlatEntityByIdInFlatEntityMaps({
          flatEntityId: target.entityId,
          flatEntityMaps: flatWorkflowMaps,
        });
      }
      default:
        return assertUnreachable(target.metadataName);
    }
  }

  private async assertPrincipalIsAnotherMemberOrThrow({
    principal,
    authContext,
  }: Omit<MetadataShareArgs, 'target'>): Promise<void> {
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

  private async findSharesOfTarget({
    target,
    workspaceId,
  }: {
    target: MetadataShareTargetInput;
    workspaceId: string;
  }): Promise<MetadataSharingDTO> {
    const metadataShares = await this.metadataShareRepository.find(
      workspaceId,
      {
        where: {
          metadataName: target.metadataName,
          entityId: target.entityId,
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
