import { type CustomHostnameListResponse } from 'cloudflare/resources/custom-hostnames/custom-hostnames';

import { isDeletedCustomHostname } from 'src/engine/core-modules/dns-manager/utils/is-deleted-custom-hostname.util';

// Cloudflare keeps listing deleted hostnames next to the live one, sometimes first.
export const pickUnsubscribeCustomHostname = <
  TCustomHostname extends Pick<CustomHostnameListResponse, 'status'>,
>(
  customHostnames: TCustomHostname[],
): TCustomHostname | undefined =>
  customHostnames.find(
    (customHostname) => !isDeletedCustomHostname(customHostname),
  ) ?? customHostnames[0];
