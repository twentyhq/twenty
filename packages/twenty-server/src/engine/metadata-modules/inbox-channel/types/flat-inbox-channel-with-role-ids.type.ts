import { type FlatInboxChannel } from 'src/engine/metadata-modules/flat-inbox-channel/types/flat-inbox-channel.type';

export type FlatInboxChannelWithRoleIds = FlatInboxChannel & {
  roleIds: string[];
};
