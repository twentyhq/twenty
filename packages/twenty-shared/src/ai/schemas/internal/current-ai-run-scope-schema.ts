import { z } from 'zod';

import { rolePermissionGrantsSchema } from '@/application/rolePermissionGrantsSchema';

export const currentAiRunScopeSchema = z
  .strictObject(rolePermissionGrantsSchema.shape)
  .omit({
    canAccessAllInboxChannels: true,
    canAccessAllAgentChatChannels: true,
  });
