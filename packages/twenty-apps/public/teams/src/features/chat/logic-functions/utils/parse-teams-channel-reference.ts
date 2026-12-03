import { isNonEmptyString } from '@sniptt/guards';

import { TEAMS_CHANNEL_LINK_PATH_PREFIX } from 'src/features/chat/logic-functions/constants/teams-channel-link-path-prefix';
import { TEAMS_CHANNEL_THREAD_ID_PATTERN } from 'src/features/chat/logic-functions/constants/teams-channel-thread-id-pattern';
import { type TeamsChannelReference } from 'src/features/chat/logic-functions/types/teams-channel-reference.type';

const isTeamsChannelThreadId = (value: string): boolean =>
  TEAMS_CHANNEL_THREAD_ID_PATTERN.test(value);

const parseTeamsChannelLink = (
  channelLink: string,
): TeamsChannelReference | undefined => {
  let url: URL;

  try {
    url = new URL(channelLink);
  } catch {
    return undefined;
  }

  if (!url.pathname.startsWith(TEAMS_CHANNEL_LINK_PATH_PREFIX)) {
    return undefined;
  }

  const [encodedChannelId] = url.pathname
    .slice(TEAMS_CHANNEL_LINK_PATH_PREFIX.length)
    .split('/');

  let channelId: string;

  try {
    channelId = decodeURIComponent(encodedChannelId);
  } catch {
    return undefined;
  }

  if (!isTeamsChannelThreadId(channelId)) {
    return undefined;
  }

  const tenantId = url.searchParams.get('tenantId');

  return isNonEmptyString(tenantId) ? { channelId, tenantId } : { channelId };
};

export const parseTeamsChannelReference = (
  channelLinkOrId: string,
): TeamsChannelReference | undefined => {
  const trimmedValue = channelLinkOrId.trim();

  return isTeamsChannelThreadId(trimmedValue)
    ? { channelId: trimmedValue }
    : parseTeamsChannelLink(trimmedValue);
};
