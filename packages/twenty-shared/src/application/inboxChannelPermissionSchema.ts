import { inboxChannelPermissionFieldsSchema } from '@/application/internal/inboxChannelPermissionFieldsSchema';

export const inboxChannelPermissionSchema =
  inboxChannelPermissionFieldsSchema.transform(
    ({ canAccessAllInboxChannels, canAccessAllAgentChatChannels }) =>
      canAccessAllInboxChannels ?? canAccessAllAgentChatChannels,
  );
