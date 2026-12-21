import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { In, IsNull, Repository } from 'typeorm';

import { MEMBER_EMAIL_PROVIDERS } from 'src/engine/metadata-modules/connected-account/constants/member-email-providers.constant';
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
        where: [
          {
            workspaceId,
            archivedAt: IsNull(),
            scope: 'USER',
            provider: In(MEMBER_EMAIL_PROVIDERS),
          },
          // An explicit shared inbox can also appear in someone's send-as list.
          {
            workspaceId,
            archivedAt: IsNull(),
            provider: ConnectedAccountProvider.EMAIL_GROUP,
          },
        ],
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
