import { isDefined } from 'twenty-shared/utils';

const DEFAULT_HTTP_PORT = 80;

export const parseForwardTarget = (
  requestTarget: string | undefined,
): { host: string; port: number; authority: string; path: string } | null => {
  if (!isDefined(requestTarget) || !URL.canParse(requestTarget)) {
    return null;
  }

  const url = new URL(requestTarget);

  if (url.protocol !== 'http:' || url.hostname === '') {
    return null;
  }

  return {
    host: url.hostname,
    port: url.port === '' ? DEFAULT_HTTP_PORT : Number(url.port),
    authority: url.host,
    path: `${url.pathname}${url.search}`,
  };
};
