import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { AgentChatThreadAccessService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-thread-access.service';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

// canAccessAllTools grants the AI flag to the whole role
const CHAT_ACCESS_PROPERTIES = [
  'canAccessAllAgentChatChannels',
  'canAccessAllTools',
] as const;

const hasChatAccessProperty = (role: object): boolean =>
  CHAT_ACCESS_PROPERTIES.some(
    (property) =>
      property in role && (role as Record<string, unknown>)[property] === true,
  );

const isAllChannelsAccessChanged = (event: MetadataEvent): boolean => {
  switch (event.type) {
    case 'created':
      return hasChatAccessProperty(event.properties.after);
    case 'updated':
      return CHAT_ACCESS_PROPERTIES.some(
        (property) => property in event.properties.diff,
      );
    case 'deleted':
      return hasChatAccessProperty(event.properties.before);
  }
};

// Roles also change through AI role tools and app syncs, not only role mutations
@Injectable()
export class AgentChatChannelRoleAccessListener {
  constructor(
    private readonly threadAccessService: AgentChatThreadAccessService,
  ) {}

  @OnEvent('metadata.role.created')
  async handleCreatedRoles(batch: MetadataEventBatch<'role'>): Promise<void> {
    await this.syncAccessIfChanged(batch);
  }

  @OnEvent('metadata.role.updated')
  async handleUpdatedRoles(batch: MetadataEventBatch<'role'>): Promise<void> {
    await this.syncAccessIfChanged(batch);
  }

  @OnEvent('metadata.role.deleted')
  async handleDeletedRoles(batch: MetadataEventBatch<'role'>): Promise<void> {
    await this.syncAccessIfChanged(batch);
  }

  private async syncAccessIfChanged({
    workspaceId,
    events,
  }: MetadataEventBatch<'role'>): Promise<void> {
    if (!events.some(isAllChannelsAccessChanged)) {
      return;
    }

    await this.threadAccessService.scheduleChannelAccessSync(workspaceId);
  }
}
