import { type InboxChannelEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel.entity';
import { type UniversalFlatEntityFrom } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-from.type';

export type UniversalFlatInboxChannel = UniversalFlatEntityFrom<
  InboxChannelEntity,
  'agentChatChannel'
>;
