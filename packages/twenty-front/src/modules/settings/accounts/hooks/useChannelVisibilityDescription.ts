import { useQuery } from '@apollo/client/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';

import { GET_ROLES_BYPASSING_CHANNEL_VISIBILITY } from '@/settings/accounts/graphql/queries/getRolesBypassingChannelVisibility';
import { type RolesBypassingChannelVisibilityQuery } from '~/generated-metadata/graphql';

type UseChannelVisibilityDescriptionParams = {
  channelKind: 'message' | 'calendar';
  shouldSkipQuery?: boolean;
};

export const useChannelVisibilityDescription = ({
  channelKind,
  shouldSkipQuery = false,
}: UseChannelVisibilityDescriptionParams): string => {
  const { t } = useLingui();
  const { data } = useQuery<RolesBypassingChannelVisibilityQuery>(
    GET_ROLES_BYPASSING_CHANNEL_VISIBILITY,
    { fetchPolicy: 'cache-and-network', skip: shouldSkipQuery },
  );

  const isMessageChannel = channelKind === 'message';
  const bypassingRoles = isMessageChannel
    ? data?.rolesBypassingChannelVisibility.messages
    : data?.rolesBypassingChannelVisibility.calendarEvents;
  const isAdminRoleIncluded = bypassingRoles?.isAdminRoleIncluded ?? false;
  const otherRoleCount = bypassingRoles?.otherRoleCount ?? 0;

  if (isAdminRoleIncluded && otherRoleCount > 0 && isMessageChannel) {
    return plural(otherRoleCount, {
      one: `Define what will be visible to other users in your workspace. Admins and ${otherRoleCount} other role can read all your emails, whatever you choose here.`,
      other: `Define what will be visible to other users in your workspace. Admins and ${otherRoleCount} other roles can read all your emails, whatever you choose here.`,
    });
  }

  if (isAdminRoleIncluded && otherRoleCount > 0) {
    return plural(otherRoleCount, {
      one: `Define what will be visible to other users in your workspace. Admins and ${otherRoleCount} other role can see all your events, whatever you choose here.`,
      other: `Define what will be visible to other users in your workspace. Admins and ${otherRoleCount} other roles can see all your events, whatever you choose here.`,
    });
  }

  if (isAdminRoleIncluded && isMessageChannel) {
    return t`Define what will be visible to other users in your workspace. Admins can read all your emails, whatever you choose here.`;
  }

  if (isAdminRoleIncluded) {
    return t`Define what will be visible to other users in your workspace. Admins can see all your events, whatever you choose here.`;
  }

  if (otherRoleCount > 0 && isMessageChannel) {
    return plural(otherRoleCount, {
      one: `Define what will be visible to other users in your workspace. ${otherRoleCount} role can read all your emails, whatever you choose here.`,
      other: `Define what will be visible to other users in your workspace. ${otherRoleCount} roles can read all your emails, whatever you choose here.`,
    });
  }

  if (otherRoleCount > 0) {
    return plural(otherRoleCount, {
      one: `Define what will be visible to other users in your workspace. ${otherRoleCount} role can see all your events, whatever you choose here.`,
      other: `Define what will be visible to other users in your workspace. ${otherRoleCount} roles can see all your events, whatever you choose here.`,
    });
  }

  return t`Define what will be visible to other users in your workspace`;
};
