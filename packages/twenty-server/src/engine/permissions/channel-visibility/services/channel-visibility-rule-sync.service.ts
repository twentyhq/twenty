import { Injectable } from '@nestjs/common';

import { WorkspaceMemberIndividualRoleSyncService } from 'src/engine/permissions/workspace-member-individual-role/services/workspace-member-individual-role-sync.service';

@Injectable()
export class ChannelVisibilityRuleSyncService {
  constructor(
    private readonly workspaceMemberIndividualRoleSyncService: WorkspaceMemberIndividualRoleSyncService,
  ) {}

  async syncWorkspace(workspaceId: string): Promise<void> {
    await this.workspaceMemberIndividualRoleSyncService.syncWorkspace(
      workspaceId,
    );
  }
}
