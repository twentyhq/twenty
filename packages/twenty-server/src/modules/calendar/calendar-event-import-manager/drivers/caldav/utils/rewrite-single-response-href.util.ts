import { isDefined } from 'twenty-shared/utils';

import { isSameCalDavResource } from 'src/modules/calendar/calendar-event-import-manager/drivers/caldav/utils/is-same-caldav-resource.util';

const RESPONSE_OPENING_TAG = /<(?:[\w.-]+:)?response\b[^>]*>/g;

const RESPONSE_HREF =
  /(<(?:[\w.-]+:)?response\b[^>]*>\s*<((?:[\w.-]+:)?href)\b[^>]*>)([^<]*)(<\/\2>)/;

export const rewriteSingleResponseHref = ({
  multistatus,
  requestUrl,
}: {
  multistatus: string;
  requestUrl: string;
}): string => {
  if ((multistatus.match(RESPONSE_OPENING_TAG) ?? []).length !== 1) {
    return multistatus;
  }

  const href = multistatus.match(RESPONSE_HREF)?.[3]?.trim();
  const requestPathname = URL.parse(requestUrl)?.pathname;

  if (
    !isDefined(href) ||
    !isDefined(requestPathname) ||
    isSameCalDavResource(href, requestUrl)
  ) {
    return multistatus;
  }

  return multistatus.replace(
    RESPONSE_HREF,
    (
      _match,
      opening: string,
      _tagName: string,
      _href: string,
      closing: string,
    ) => `${opening}${requestPathname.replace(/&/g, '&amp;')}${closing}`,
  );
};
