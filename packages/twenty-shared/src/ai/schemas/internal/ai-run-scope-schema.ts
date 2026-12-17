import { z } from 'zod';

import { rolePermissionGrantsSchema } from '@/application/rolePermissionGrantsSchema';

// ungranted is denied, but members and system objects stay readable
export const aiRunScopeSchema = z
  .strictObject(rolePermissionGrantsSchema.shape)
  .omit({
    canAccessAllInboxChannels: true,
    canAccessAllAgentChatChannels: true,
  })
  .extend({
    applicationUniversalIdentifiers: z.array(z.string()).optional(),
  });
