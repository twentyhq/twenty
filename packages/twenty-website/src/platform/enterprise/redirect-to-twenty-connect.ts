import { isDefined } from 'twenty-shared/utils';

import { getTwentyConnectUrl } from './get-twenty-connect-url';

// Twenty Connect's own Cloudflare Access would refuse a forwarded request: the caller signs in there instead.
export const redirectToTwentyConnect = (request: Request): Response | null => {
  const connectUrl = getTwentyConnectUrl(request);

  return isDefined(connectUrl) ? Response.redirect(connectUrl, 308) : null;
};
