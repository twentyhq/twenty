import { type InboxChannelRoleEntity } from 'src/engine/metadata-modules/inbox-channel/entities/inbox-channel-role.entity';
import { type UniversalFlatEntityFrom } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-from.type';

export type UniversalFlatInboxChannelRole = UniversalFlatEntityFrom<
  InboxChannelRoleEntity,
  'agentChatChannelRole'
>;
