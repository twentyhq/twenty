import { isNonEmptyString } from 'twenty-shared/utils';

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

  // Twenty Connect's redirects are for the caller to follow, as when it answered through a service binding.
  return fetch(new Request(connectUrl, request), { redirect: 'manual' });
};
