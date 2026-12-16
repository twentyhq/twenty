import { z } from 'zod';

import { isDefined } from '@/utils/validation/isDefined';

export const inboxChannelPermissionSchema = z
  .object({
    canAccessAllInboxChannels: z.boolean().optional(),
    canAccessAllAgentChatChannels: z.boolean().optional(),
  })
  .refine(
    ({ canAccessAllInboxChannels, canAccessAllAgentChatChannels }) =>
      !isDefined(canAccessAllInboxChannels) ||
      !isDefined(canAccessAllAgentChatChannels) ||
      canAccessAllInboxChannels === canAccessAllAgentChatChannels,
    'canAccessAllInboxChannels and canAccessAllAgentChatChannels must agree.',
  );
