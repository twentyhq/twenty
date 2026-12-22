import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';

import { ConnectedAccountProvider } from 'twenty-shared/types';
import { IsNull, Not, Repository } from 'typeorm';

import { ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { WorkspaceCacheService } from 'src/engine/workspace-cache/services/workspace-cache.service';
import { type ConnectedAccountHandles } from 'src/modules/match-participant/workspace-member-handle/types/connected-account-handles.type';
import { buildWorkspaceMemberIdByConnectedHandle } from 'src/modules/match-participant/workspace-member-handle/utils/build-workspace-member-id-by-connected-handle.util';

@Injectable()
export class WorkspaceMemberHandleService {
  constructor(
    private readonly workspaceCacheService: WorkspaceCacheService,
    @InjectRepository(ConnectedAccountEntity)
    private readonly connectedAccountRepository: Repository<ConnectedAccountEntity>,
  ) {}

  async findActiveConnectedAccounts(
    workspaceId: string,
  ): Promise<ConnectedAccountHandles[]> {
    return this.connectedAccountRepository.find({
      where: {
        workspaceId,
        archivedAt: IsNull(),
        provider: Not(ConnectedAccountProvider.APP),
      },
      select: {
        provider: true,
        scope: true,
        userWorkspaceId: true,
        handle: true,
        handleAliases: true,
      },
    });
  }

  async findWorkspaceMemberIdByConnectedHandle(
    workspaceId: string,
  ): Promise<Map<string, string>> {
    const [{ flatWorkspaceMemberMaps }, connectedAccounts] = await Promise.all([
      this.workspaceCacheService.getOrRecompute(workspaceId, [
        'flatWorkspaceMemberMaps',
      ]),
      this.findActiveConnectedAccounts(workspaceId),
    ]);

    return buildWorkspaceMemberIdByConnectedHandle({
      connectedAccounts,
      flatWorkspaceMemberMaps,
    });
  }
}
