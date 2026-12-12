import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';

import { TEAMS_CHANNEL_LINK_PATH_PREFIX } from 'src/features/chat/logic-functions/constants/teams-channel-link-path-prefix';
import { TEAMS_CHANNEL_THREAD_ID_PATTERN } from 'src/features/chat/logic-functions/constants/teams-channel-thread-id-pattern';
import { type TeamsChannelReference } from 'src/features/chat/logic-functions/types/teams-channel-reference.type';

const decodeUriComponentSafely = (value: string): string | undefined => {
  try {
    return decodeURIComponent(value);
  } catch {
    return undefined;
  }
};

export const parseTeamsChannelLink = (
  channelLink: string,
): TeamsChannelReference | undefined => {
  if (!URL.canParse(channelLink)) {
    return undefined;
  }

  const { pathname, searchParams } = new URL(channelLink);

  if (!pathname.startsWith(TEAMS_CHANNEL_LINK_PATH_PREFIX)) {
    return undefined;
  }

  const [encodedChannelId] = pathname
    .slice(TEAMS_CHANNEL_LINK_PATH_PREFIX.length)
    .split('/');

  const channelId = decodeUriComponentSafely(encodedChannelId);
  const tenantId = searchParams.get('tenantId');

  if (
    !isDefined(channelId) ||
    !TEAMS_CHANNEL_THREAD_ID_PATTERN.test(channelId) ||
    !isNonEmptyString(tenantId)
  ) {
    return undefined;
  }

  return { channelId, tenantId };
};
