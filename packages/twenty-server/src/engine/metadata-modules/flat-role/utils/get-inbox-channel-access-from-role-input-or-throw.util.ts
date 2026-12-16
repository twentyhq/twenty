import { msg } from '@lingui/core/macro';
import { inboxChannelPermissionSchema } from 'twenty-shared/application';

import { type CreateRoleInput } from 'src/engine/metadata-modules/role/dtos/create-role.input';
import {
  PermissionsException,
  PermissionsExceptionCode,
} from 'src/engine/permissions/permissions.exception';

export const getInboxChannelAccessFromRoleInputOrThrow = ({
  canAccessAllInboxChannels,
  canAccessAllAgentChatChannels,
}: Pick<
  CreateRoleInput,
  'canAccessAllInboxChannels' | 'canAccessAllAgentChatChannels'
>): boolean | undefined => {
  const channelAccess = inboxChannelPermissionSchema.safeParse({
    canAccessAllInboxChannels: canAccessAllInboxChannels ?? undefined,
    canAccessAllAgentChatChannels: canAccessAllAgentChatChannels ?? undefined,
  });

  if (!channelAccess.success) {
    throw new PermissionsException(
      'Invalid inbox channel permissions',
      PermissionsExceptionCode.INVALID_ARG,
      {
        userFriendlyMessage: msg`The two settings for access to all inbox channels must agree.`,
      },
    );
  }

  return (
    channelAccess.data.canAccessAllInboxChannels ??
    channelAccess.data.canAccessAllAgentChatChannels
  );
};
