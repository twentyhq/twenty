import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

import { isString } from '@sniptt/guards';

import { AgentChatChannelMetadataService } from 'src/engine/metadata-modules/agent-chat-channel/services/agent-chat-channel-metadata.service';
import { AgentChatChannelGrantService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel-grant.service';
import { AgentChatChannelService } from 'src/engine/metadata-modules/ai/ai-chat/services/agent-chat-channel.service';
import { type MetadataEventBatch } from 'src/engine/subscriptions/metadata-event/types/metadata-event-batch.type';
import { type MetadataEvent } from 'src/engine/workspace-manager/workspace-migration/workspace-migration-runner/types/metadata-event.type';

const getChannelId = (event: MetadataEvent): string | undefined => {
  const channelRole =
    event.type === 'created' ? event.properties.after : event.properties.before;

  return 'channelId' in channelRole && isString(channelRole.channelId)
    ? channelRole.channelId
    : undefined;
};

// Application syncs and uninstalls change channels through migrations, which
// skip the thread moves, grant rewrites and views the channel mutations handle
@Injectable()
export class AgentChatChannelMetadataSyncListener {
  constructor(
    private readonly channelService: AgentChatChannelService,
    private readonly channelMetadataService: AgentChatChannelMetadataService,
    private readonly channelGrantService: AgentChatChannelGrantService,
  ) {}

  @OnEvent('metadata.agentChatChannel.created')
  async handleCreatedChannels({
    workspaceId,
  }: MetadataEventBatch<'agentChatChannel'>): Promise<void> {
    await this.channelMetadataService.ensureChannelViewsExist(workspaceId);
  }

  @OnEvent('metadata.agentChatChannel.deleted')
  async handleDeletedChannels({
    workspaceId,
    events,
  }: MetadataEventBatch<'agentChatChannel'>): Promise<void> {
    await this.channelService.moveThreadsOfDeletedChannelsToGeneral({
      workspaceId,
      channelIds: events.map(({ recordId }) => recordId),
    });
  }

  @OnEvent('metadata.agentChatChannelRole.created')
  async handleCreatedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.rewriteChannelGrants(batch);
  }

  @OnEvent('metadata.agentChatChannelRole.deleted')
  async handleDeletedChannelRoles(
    batch: MetadataEventBatch<'agentChatChannelRole'>,
  ): Promise<void> {
    await this.rewriteChannelGrants(batch);
  }

  private async rewriteChannelGrants({
    workspaceId,
    events,
  }: MetadataEventBatch<'agentChatChannelRole'>): Promise<void> {
    const channelIds = new Set(
      events.map(getChannelId).filter((channelId) => isString(channelId)),
    );

    for (const channelId of channelIds) {
      await this.channelGrantService.enqueueChannelGrantsRewrite({
        workspaceId,
        channelId,
      });
    }
  }
}
