import { LOOPBACK_HOSTNAMES } from '../constants/LOOPBACK_HOSTNAMES';

export const isAllowedWorkspaceUrl = (url: URL): boolean =>
  url.protocol === 'https:' ||
  (url.protocol === 'http:' && LOOPBACK_HOSTNAMES.includes(url.hostname));
