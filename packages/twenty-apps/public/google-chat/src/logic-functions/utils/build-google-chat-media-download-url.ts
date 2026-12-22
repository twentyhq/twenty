import { isNonEmptyString } from '@sniptt/guards';

import { GOOGLE_CHAT_API_BASE_URL } from 'src/logic-functions/constants/google-chat-api-base-url';

const MEDIA_URL_PREFIX = `${GOOGLE_CHAT_API_BASE_URL}/media/`;

const DOT_SEGMENTS = ['.', '..'];

// The resource name arrives in the event, so it must not be able to point the request anywhere but the media API
export const buildGoogleChatMediaDownloadUrl = (
  mediaResourceName: string,
): URL | undefined => {
  const segments = mediaResourceName.split('/');

  if (
    segments.some(
      (segment) => !isNonEmptyString(segment) || DOT_SEGMENTS.includes(segment),
    )
  ) {
    return undefined;
  }

  const url = new URL(
    `${MEDIA_URL_PREFIX}${segments.map(encodeURIComponent).join('/')}`,
  );

  if (!url.href.startsWith(MEDIA_URL_PREFIX)) {
    return undefined;
  }

  url.search = new URLSearchParams({ alt: 'media' }).toString();

  return url;
};
