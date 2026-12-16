import { type LegacyCompliantRoleManifest } from '@/application/roleManifestType';
import { isDefined } from '@/utils/validation/isDefined';

export const toLegacyInboxChannelPermission = <
  TRole extends Pick<
    LegacyCompliantRoleManifest,
    'canAccessAllInboxChannels' | 'canAccessAllAgentChatChannels'
  >,
>({
  canAccessAllInboxChannels,
  ...role
}: TRole) => ({
  ...role,
  ...(isDefined(canAccessAllInboxChannels)
    ? { canAccessAllAgentChatChannels: canAccessAllInboxChannels }
    : {}),
});
