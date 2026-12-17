import { isDefined } from 'twenty-shared/utils';

import { getTwentyConnectUrl } from './get-twenty-connect-url';

// For a route Twenty Connect keeps behind its own Cloudflare Access application:
// a forwarded request cannot pass it, so the caller is sent there to sign in.
export const redirectToTwentyConnect = (request: Request): Response | null => {
  const connectUrl = getTwentyConnectUrl(request);

  return isDefined(connectUrl) ? Response.redirect(connectUrl, 308) : null;
};
