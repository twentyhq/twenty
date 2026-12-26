import { isNonEmptyString } from 'twenty-shared/utils';

export const getTwentyConnectUrl = (request: Request): URL | null => {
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

  return new URL(
    requestUrl.pathname.replace(/^\/api\/enterprise\//, '/v1/enterprise/') +
      requestUrl.search,
    twentyConnectUrl,
  );
};
