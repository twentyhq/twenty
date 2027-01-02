import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { getTwentyConnectUrl } from './get-twenty-connect-url';

const ORIGIN_SECRET_HEADER = 'x-twenty-connect-origin-secret';

export const forwardToTwentyConnect = async (
  request: Request,
): Promise<Response | null> => {
  const connectUrl = getTwentyConnectUrl(request);

  if (!isDefined(connectUrl)) {
    return null;
  }

  const connectRequest = new Request(connectUrl, request);
  const originSecret = process.env.TWENTY_CONNECT_ORIGIN_SECRET;

  // Twenty Connect's load balancer only answers requests carrying this secret; a local Twenty Connect has none.
  if (isNonEmptyString(originSecret)) {
    connectRequest.headers.set(ORIGIN_SECRET_HEADER, originSecret);
  } else {
    console.error(
      '[enterprise] TWENTY_CONNECT_ORIGIN_SECRET is missing; forwarding without it',
    );
  }

  // Twenty Connect's redirects are for the caller to follow, as when it answered through a service binding.
  return fetch(connectRequest, { redirect: 'manual' });
};
