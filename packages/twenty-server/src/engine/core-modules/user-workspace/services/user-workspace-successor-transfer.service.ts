import { Injectable } from '@nestjs/common';

import { isDefined } from 'twenty-shared/utils';

import { UserWorkspaceSuccessorService } from 'src/engine/core-modules/user-workspace/services/user-workspace-successor.service';
import { type UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { ConnectedAccountOwnershipTransferService } from 'src/engine/metadata-modules/connected-account/services/connected-account-ownership-transfer.service';
import { PrivateMetadataSuccessorTransferService } from 'src/engine/permissions/metadata-permissions/services/private-metadata-successor-transfer.service';
import { PrivateRecordWriteService } from 'src/engine/permissions/private-record/services/private-record-write.service';
import { RecordSharingWriteService } from 'src/engine/permissions/record-share/services/record-sharing-write.service';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';

@Injectable()
export class UserWorkspaceSuccessorTransferService {
  constructor(
    private readonly connectedAccountOwnershipTransferService: ConnectedAccountOwnershipTransferService,
    private readonly recordSharingWriteService: RecordSharingWriteService,
    private readonly privateRecordWriteService: PrivateRecordWriteService,
    private readonly privateMetadataSuccessorTransferService: PrivateMetadataSuccessorTransferService,
    private readonly userWorkspaceSuccessorService: UserWorkspaceSuccessorService,
    private readonly workspaceCacheService: WorkspaceCacheService,
  ) {}

  async transferToSuccessor({
    removedUserWorkspace,
    removedWorkspaceMemberId,
    actingUserWorkspaceId,
  }: {
    removedUserWorkspace: UserWorkspaceEntity;
    removedWorkspaceMemberId: string;
    actingUserWorkspaceId?: string;
  }): Promise<void> {
    await this.connectedAccountOwnershipTransferService.transferConnectedAccountsOwnershipToSuccessor(
      {
        removedUserWorkspace,
        actingUserWorkspaceId,
      },
    );

    const { workspaceId } = removedUserWorkspace;
    const successorWorkspaceMemberId =
      await this.findSuccessorWorkspaceMemberId({
        removedUserWorkspace,
        actingUserWorkspaceId,
      });

    await this.recordSharingWriteService.transferRecordSharesToSuccessor({
      workspaceId,
      removedWorkspaceMemberId,
      successorWorkspaceMemberId,
    });

    if (isDefined(successorWorkspaceMemberId)) {
      await this.privateRecordWriteService.grantPrivateRecordsToSuccessor({
        workspaceId,
        removedWorkspaceMemberId,
        successorWorkspaceMemberId,
      });
    }

    await this.privateMetadataSuccessorTransferService.transferPrivateMetadataToSuccessor(
      {
        removedUserWorkspace,
        actingUserWorkspaceId,
      },
    );
  }

  private async findSuccessorWorkspaceMemberId({
    removedUserWorkspace,
    actingUserWorkspaceId,
  }: {
    removedUserWorkspace: Pick<UserWorkspaceEntity, 'id' | 'workspaceId'>;
    actingUserWorkspaceId?: string;
  }): Promise<string | undefined> {
    const successorUserWorkspace =
      await this.userWorkspaceSuccessorService.findSuccessorUserWorkspace({
        removedUserWorkspace,
        actingUserWorkspaceId,
      });

    if (!isDefined(successorUserWorkspace)) {
      return undefined;
    }

    const { flatWorkspaceMemberMaps } =
      await this.workspaceCacheService.getOrRecompute(
        removedUserWorkspace.workspaceId,
        ['flatWorkspaceMemberMaps'],
      );

    // The cache keeps soft-deleted members, so idByUserId may point at one
    const successorWorkspaceMember = Object.values(
      flatWorkspaceMemberMaps.byId,
    ).find(
      (workspaceMember) =>
        isDefined(workspaceMember) &&
        workspaceMember.userId === successorUserWorkspace.userId &&
        !isDefined(workspaceMember.deletedAt),
    );

    return successorWorkspaceMember?.id;
  }
}
