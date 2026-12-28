/* @license Enterprise */

import { Injectable } from '@nestjs/common';

import { msg } from '@lingui/core/macro';
import {
  RecordShareAccessLevel,
  RecordSharePrincipalType,
} from 'twenty-shared/types';
import { assertUnreachable, isDefined } from 'twenty-shared/utils';

import { type UserWorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { NotFoundError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';
import { MetadataShareEntity } from 'src/engine/core-modules/metadata-share/metadata-share.entity';
import { findFlatEntityByIdInFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/utils/find-flat-entity-by-id-in-flat-entity-maps.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import {
  type ShareableMetadataInput,
  type MetadataSharingDTO,
} from 'src/engine/permissions/internal/metadata-share/dtos/metadata-sharing.dto';
import { ShareableMetadataName } from 'src/engine/permissions/metadata-share/enums/shareable-metadata-name.enum';
import { resolveMetadataSharePrincipal } from 'src/engine/permissions/internal/metadata-share/utils/resolve-metadata-share-principal.util';
import { type RecordSharePrincipalInput } from 'src/engine/permissions/internal/record-share/dtos/record-sharing.dto';
import { assertRecordSharePrincipalExistsOrThrow } from 'src/engine/permissions/internal/record-share/utils/assert-record-share-principal-exists-or-throw.util';
import { resolveRecordSharePrincipalOrThrow } from 'src/engine/permissions/internal/record-share/utils/resolve-record-share-principal-or-throw.util';
import { resolveRecordSharePrincipalUserWorkspaceId } from 'src/engine/permissions/internal/record-share/utils/resolve-record-share-principal-user-workspace-id.util';
import {
  RecordShareException,
  RecordShareExceptionCode,
} from 'src/engine/permissions/record-share/record-share.exception';
import { InjectWorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/inject-workspace-scoped-repository.decorator';
import { WorkspaceScopedRepository } from 'src/engine/twenty-orm/workspace-scoped-repository/workspace-scoped-repository';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { GRANTABLE_METADATA_SHARE_ACCESS_LEVELS } from 'src/engine/permissions/internal/metadata-share/constants/grantable-metadata-share-access-levels.constant';

type MetadataSharingArgs = {
  metadata: ShareableMetadataInput;
  authContext: UserWorkspaceAuthContext;
};

type MetadataShareArgs = MetadataSharingArgs & {
  principal: RecordSharePrincipalInput;
};

type SharedWithIds =
  | { sharedWithUserWorkspaceId: string }
  | { sharedWithRoleId: string };

@Injectable()
export class MetadataSharingService {
  constructor(
    @InjectWorkspaceScopedRepository(MetadataShareEntity)
    private readonly metadataShareRepository: WorkspaceScopedRepository<MetadataShareEntity>,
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
    principal,
    accessLevel,
  }: MetadataShareArgs & {
    accessLevel: RecordShareAccessLevel;
  }): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;
    const manageableMetadata = await this.findManageableMetadataOrThrow({
      metadata,
      authContext,
    });

    if (!manageableMetadata.isPrivate) {
      throw new RecordShareException(
        `${metadata.metadataName} ${metadata.metadataId} is not private`,
        RecordShareExceptionCode.INVALID_SHARE_WITH,
        { userFriendlyMessage: msg`Only private items can be shared.` },
      );
    }

    if (!GRANTABLE_METADATA_SHARE_ACCESS_LEVELS.includes(accessLevel)) {
      throw new RecordShareException(
        `Access level "${accessLevel}" must be one of ${GRANTABLE_METADATA_SHARE_ACCESS_LEVELS.join(', ')}`,
        RecordShareExceptionCode.INVALID_SHARE_WITH,
        { userFriendlyMessage: msg`Invalid access level.` },
      );
    }

    const sharedWithIds = await this.resolveSharedWithIdsOrThrow({
      principal,
      workspaceId,
    });

    await this.assertCanBeSharedWithOrThrow({
      sharedWithIds,
      authContext,
    });

    await this.metadataShareRepository.upsert(
      workspaceId,
      {
        metadataName: metadata.metadataName,
        metadataId: metadata.metadataId,
        ...sharedWithIds,
        accessLevel,
        applicationId: authContext.workspace.workspaceCustomApplicationId,
        createdByUserWorkspaceId: authContext.userWorkspaceId,
      },
      {
        conflictPaths: [
          'workspaceId',
          'metadataName',
          'metadataId',
          'sharedWithRoleId' in sharedWithIds
            ? 'sharedWithRoleId'
            : 'sharedWithUserWorkspaceId',
        ],
        skipUpdateIfNoValuesChanged: true,
      },
    );

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatMetadataShareMaps',
    ]);

    return this.findSharesOfMetadata({ metadata, workspaceId });
  }

  async removeMetadataShare({
    metadata,
    authContext,
    principal,
  }: MetadataShareArgs): Promise<MetadataSharingDTO> {
    const workspaceId = authContext.workspace.id;

    await this.findManageableMetadataOrThrow({ metadata, authContext });

    const sharedWithIds = await this.resolveSharedWithIdsOrThrow({
      principal,
      workspaceId,
    });

    await this.metadataShareRepository.delete(workspaceId, {
      metadataName: metadata.metadataName,
      metadataId: metadata.metadataId,
      ...sharedWithIds,
    });

    await this.workspaceCacheService.invalidateAndRecompute(workspaceId, [
      'flatMetadataShareMaps',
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
      throw new NotFoundError(
        `${metadata.metadataName} ${metadata.metadataId} not found`,
        { userFriendlyMessage: msg`Not found.` },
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

  private async resolveSharedWithIdsOrThrow({
    principal: principalInput,
    workspaceId,
  }: Pick<MetadataShareArgs, 'principal'> & {
    workspaceId: string;
  }): Promise<SharedWithIds> {
    const principal = resolveRecordSharePrincipalOrThrow(principalInput);
    const { flatWorkspaceMemberMaps, flatRoleMaps } =
      await this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
        'flatRoleMaps',
      ]);

    assertRecordSharePrincipalExistsOrThrow({
      principal,
      flatWorkspaceMemberMaps,
      flatRoleMaps,
    });

    if (principal.principalType === RecordSharePrincipalType.ROLE) {
      return { sharedWithRoleId: principal.principalId };
    }

    const sharedWithUserWorkspaceId =
      resolveRecordSharePrincipalUserWorkspaceId({
        principal,
        flatWorkspaceMemberMaps,
      });

    if (!isDefined(sharedWithUserWorkspaceId)) {
      throw new RecordShareException(
        `Workspace member ${principal.principalId} has no user workspace`,
        RecordShareExceptionCode.INVALID_SHARE_WITH,
      );
    }

    return { sharedWithUserWorkspaceId };
  }

  private async assertCanBeSharedWithOrThrow({
    sharedWithIds,
    authContext,
  }: {
    sharedWithIds: SharedWithIds;
    authContext: Pick<UserWorkspaceAuthContext, 'userWorkspaceId'> & {
      workspace: Pick<UserWorkspaceAuthContext['workspace'], 'id'>;
    };
  }): Promise<void> {
    if ('sharedWithUserWorkspaceId' in sharedWithIds) {
      if (
        sharedWithIds.sharedWithUserWorkspaceId === authContext.userWorkspaceId
      ) {
        throw new RecordShareException(
          'Metadata cannot be shared with its creator',
          RecordShareExceptionCode.INVALID_SHARE_WITH,
          { userFriendlyMessage: msg`It is already yours.` },
        );
      }

      return;
    }

    const { flatRoleMaps } = await this.workspaceCacheService.getOrRecompute(
      authContext.workspace.id,
      ['flatRoleMaps'],
    );
    const flatRole = findFlatEntityByIdInFlatEntityMaps({
      flatEntityId: sharedWithIds.sharedWithRoleId,
      flatEntityMaps: flatRoleMaps,
    });

    if (!flatRole?.canBeAssignedToUsers) {
      throw new RecordShareException(
        `Role ${sharedWithIds.sharedWithRoleId} cannot be held by a member`,
        RecordShareExceptionCode.INVALID_SHARE_WITH,
        { userFriendlyMessage: msg`No member can have this role.` },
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
    const [metadataShares, { flatWorkspaceMemberMaps }] = await Promise.all([
      this.metadataShareRepository.find(workspaceId, {
        where: {
          metadataName: metadata.metadataName,
          metadataId: metadata.metadataId,
        },
        order: { createdAt: 'ASC' },
      }),
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]),
    ]);

    return {
      shares: metadataShares.flatMap((metadataShare) => {
        const principal = resolveMetadataSharePrincipal({
          metadataShare,
          flatWorkspaceMemberMaps,
        });

        return isDefined(principal)
          ? [
              {
                id: metadataShare.id,
                ...principal,
                accessLevel:
                  metadataShare.accessLevel ??
                  RecordShareAccessLevel.READ_WRITE,
              },
            ]
          : [];
      }),
    };
  }
}
