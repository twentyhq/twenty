import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { isDefined } from 'twenty-shared/utils';
import { Repository } from 'typeorm';

import { buildMemberEmailAccountWhere } from 'src/engine/metadata-modules/connected-account/utils/build-member-email-account-where.util';
import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { buildWorkspaceMemberIdByHandle } from 'src/modules/match-participant/utils/build-workspace-member-id-by-handle.util';

@Injectable()
export class WorkspaceMemberHandleService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
  ) {}

  async findWorkspaceMemberIdByHandle(workspaceId: string) {
    const [{ flatWorkspaceMemberMaps }, connectedAccounts] = await Promise.all([
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]),
      this.connectedAccountRepository.find({
        where: buildMemberEmailAccountWhere(workspaceId),
        select: {
          userWorkspaceId: true,
          handle: true,
          memberEmailAliases: true,
          provider: true,
        },
      }),
    ]);

    return buildWorkspaceMemberIdByHandle({
      workspaceMembers: Object.values(flatWorkspaceMemberMaps.byId).filter(
        isDefined,
      ),
      idByUserWorkspaceId: flatWorkspaceMemberMaps.idByUserWorkspaceId,
      connectedAccounts,
    });
  }
}
