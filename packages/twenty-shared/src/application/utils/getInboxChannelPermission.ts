import type z from 'zod';

import { inboxChannelPermissionSchema } from '@/application/inboxChannelPermissionSchema';

export const getInboxChannelPermission = (
  role: z.input<typeof inboxChannelPermissionSchema>,
): boolean | undefined => inboxChannelPermissionSchema.parse(role);
