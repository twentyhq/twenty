import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { ConnectedAccountProvider } from 'twenty-shared/types';
import { In, IsNull, Repository } from 'typeorm';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { buildWorkspaceMemberIdByConnectedAccountHandle } from 'src/modules/match-participant/utils/build-workspace-member-id-by-connected-account-handle.util';

@Injectable()
export class WorkspaceMemberHandleService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
  ) {}

  async findWorkspaceMemberIdByConnectedAccountHandle({
    workspaceId,
    handles,
  }: {
    workspaceId: string;
    handles: string[];
  }) {
    const [{ flatWorkspaceMemberMaps }, connectedAccounts] = await Promise.all([
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]),
      this.connectedAccountRepository.find({
        where: [
          {
            workspaceId,
            handle: In(handles),
            archivedAt: IsNull(),
            scope: 'USER',
            provider: In([
              ConnectedAccountProvider.GOOGLE,
              ConnectedAccountProvider.MICROSOFT,
              ConnectedAccountProvider.IMAP_SMTP_CALDAV,
            ]),
          },
          {
            workspaceId,
            handle: In(handles),
            archivedAt: IsNull(),
            provider: ConnectedAccountProvider.EMAIL_GROUP,
          },
        ],
        select: { provider: true, userWorkspaceId: true, handle: true },
      }),
    ]);

    return buildWorkspaceMemberIdByConnectedAccountHandle({
      connectedAccounts,
      flatWorkspaceMemberMaps,
    });
  }
}
