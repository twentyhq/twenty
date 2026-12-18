import { z } from 'zod';

import {
  applicationPermissionGrantSchema,
  rolePermissionGrantsSchema,
} from '@/application/rolePermissionGrantsSchema';

// ungranted is denied, but members and system objects stay readable; an application the scope does not list follows canAccessAllApplications
export const aiRunScopeSchema = z
  .strictObject(rolePermissionGrantsSchema.shape)
  .omit({
    canAccessAllInboxChannels: true,
    canAccessAllAgentChatChannels: true,
  })
  .extend({
    applicationPermissions: z
      .array(applicationPermissionGrantSchema)
      .optional(),
  });
