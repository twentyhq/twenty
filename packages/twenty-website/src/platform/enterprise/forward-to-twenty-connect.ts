import { isNonEmptyString } from 'twenty-shared/utils';

const ORIGIN_SECRET_HEADER = 'x-twenty-connect-origin-secret';

export const forwardToTwentyConnect = async (
  request: Request,
): Promise<Response | null> => {
  if (process.env.TWENTY_CONNECT_FORWARDING_ENABLED !== 'true') {
    return null;
  }

  const twentyConnectUrl = process.env.TWENTY_CONNECT_URL;

  if (!isNonEmptyString(twentyConnectUrl)) {
    console.error(
      '[enterprise] TWENTY_CONNECT_FORWARDING_ENABLED is set but TWENTY_CONNECT_URL is missing; answering locally',
    );

    return null;
  }

  const requestUrl = new URL(request.url);
  const connectUrl = new URL(
    requestUrl.pathname.replace(/^\/api\/enterprise\//, '/v1/enterprise/') +
      requestUrl.search,
    twentyConnectUrl,
  );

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
