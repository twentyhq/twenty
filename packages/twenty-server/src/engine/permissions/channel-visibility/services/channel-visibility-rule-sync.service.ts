import { Injectable } from '@nestjs/common';

import { CalendarChannelRuleSyncService } from 'src/engine/permissions/channel-visibility/services/calendar-channel-rule-sync.service';
import { MessageChannelRuleSyncService } from 'src/engine/permissions/channel-visibility/services/message-channel-rule-sync.service';

@Injectable()
export class ChannelVisibilityRuleSyncService {
  constructor(
    private readonly messageChannelRuleSyncService: MessageChannelRuleSyncService,
    private readonly calendarChannelRuleSyncService: CalendarChannelRuleSyncService,
  ) {}

  async syncWorkspace(workspaceId: string): Promise<void> {
    await this.messageChannelRuleSyncService.syncWorkspace(workspaceId);
    await this.calendarChannelRuleSyncService.syncWorkspace(workspaceId);
  }
}
