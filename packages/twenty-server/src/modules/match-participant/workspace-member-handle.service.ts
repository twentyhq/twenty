import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isNonEmptyArray } from 'twenty-shared/utils';
import { In, Repository } from 'typeorm';

import { UserWorkspaceEntity } from 'src/engine/core-modules/user-workspace/user-workspace.entity';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { type WorkspaceTransactionScope } from 'src/engine/twenty-orm/types/workspace-transaction-scope.type';
import { buildSystemAuthContext } from 'src/engine/twenty-orm/utils/build-system-auth-context.util';
import { getWorkspaceRepositoryWithOptionalTransaction } from 'src/engine/twenty-orm/utils/get-workspace-repository-with-optional-transaction.util';
import { WorkspaceOrmManager } from 'src/engine/twenty-orm/workspace-orm.manager';
import { WORKSPACE_MEMBER_HANDLE_PROVIDERS } from 'src/modules/match-participant/constants/workspace-member-handle-providers.constant';
import {
  buildWorkspaceMemberIdByHandle,
  type ConnectedAccountWithUserId,
} from 'src/modules/match-participant/utils/build-workspace-member-id-by-handle.util';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

@Injectable()
export class WorkspaceMemberHandleService {
  constructor(
    private readonly workspaceOrmManager: WorkspaceOrmManager,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
    @InjectRepository(UserWorkspaceEntity)
    private readonly userWorkspaceRepository: Repository<UserWorkspaceEntity>,
  ) {}

  public async findWorkspaceMemberIdByHandle({
    workspaceId,
    transactionScope,
  }: {
    workspaceId: string;
    transactionScope?: WorkspaceTransactionScope;
  }): Promise<Map<string, string>> {
    const [workspaceMembers, connectedAccounts] = await Promise.all([
      getWorkspaceRepositoryWithOptionalTransaction<WorkspaceMemberWorkspaceEntity>(
        {
          objectMetadataName: 'workspaceMember',
          transactionScope,
          workspaceOrmManager: this.workspaceOrmManager,
          shouldBypassPermissionChecks: true,
        },
      ).find({ select: { id: true, userId: true, userEmail: true } }),
      this.connectedAccountRepository
        .createQueryBuilder('connectedAccount')
        .innerJoin(
          UserWorkspaceEntity,
          'userWorkspace',
          '"userWorkspace"."id" = "connectedAccount"."userWorkspaceId"',
        )
        .select('"connectedAccount"."handle"', 'handle')
        .addSelect('"connectedAccount"."handleAliases"', 'handleAliases')
        .addSelect('"userWorkspace"."userId"', 'userId')
        .where('"connectedAccount"."workspaceId" = :workspaceId', {
          workspaceId,
        })
        .andWhere('"connectedAccount"."scope" = :scope', { scope: 'USER' })
        .andWhere('"connectedAccount"."provider" IN (:...providers)', {
          providers: WORKSPACE_MEMBER_HANDLE_PROVIDERS,
        })
        .getRawMany<ConnectedAccountWithUserId>(),
    ]);

    return buildWorkspaceMemberIdByHandle({
      workspaceMembers,
      connectedAccounts,
    });
  }

  public async findWorkspaceMemberIdsByUserWorkspaceIds({
    workspaceId,
    userWorkspaceIds,
  }: {
    workspaceId: string;
    userWorkspaceIds: string[];
  }): Promise<string[]> {
    const userWorkspaces = await this.userWorkspaceRepository.find({
      where: { workspaceId, id: In(userWorkspaceIds) },
      select: { userId: true },
    });

    if (!isNonEmptyArray(userWorkspaces)) {
      return [];
    }

    const workspaceMembers =
      await this.workspaceOrmManager.executeInWorkspaceContext(
        () =>
          getWorkspaceRepositoryWithOptionalTransaction<WorkspaceMemberWorkspaceEntity>(
            {
              objectMetadataName: 'workspaceMember',
              workspaceOrmManager: this.workspaceOrmManager,
              shouldBypassPermissionChecks: true,
            },
          ).find({
            where: {
              userId: In(userWorkspaces.map(({ userId }) => userId)),
            },
            select: { id: true },
          }),
        buildSystemAuthContext(workspaceId),
      );

    return workspaceMembers.map(({ id }) => id);
  }
}
