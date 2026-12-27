import { isDefined } from 'twenty-sdk/utils';

import { GOOGLE_CHAT_LINK_PREVIEW_OBJECT_NAMES } from 'src/logic-functions/constants/google-chat-link-preview-object-names';
import { type GoogleChatRecordLink } from 'src/logic-functions/types/google-chat-record-link.type';

const RECORD_PATH_PATTERN =
  /^\/object\/([^/]+)\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/?$/i;

const toOrigin = (url: string) =>
  URL.canParse(url) ? new URL(url).origin : undefined;

export const parseTwentyRecordLink = ({
  workspaceBaseUrls,
  url,
}: {
  workspaceBaseUrls: string[];
  url: string;
}): GoogleChatRecordLink | undefined => {
  const origin = toOrigin(url);

  if (
    !isDefined(origin) ||
    !workspaceBaseUrls.some((baseUrl) => toOrigin(baseUrl) === origin)
  ) {
    return undefined;
  }

  const [, pathObjectName, recordId] =
    RECORD_PATH_PATTERN.exec(new URL(url).pathname) ?? [];
  const objectNameSingular = GOOGLE_CHAT_LINK_PREVIEW_OBJECT_NAMES.find(
    (objectName) => objectName === pathObjectName,
  );

  if (!isDefined(objectNameSingular) || !isDefined(recordId)) {
    return undefined;
  }

  return {
    objectNameSingular,
    recordId,
    url: `${origin}/object/${objectNameSingular}/${recordId}`,
  };
};
