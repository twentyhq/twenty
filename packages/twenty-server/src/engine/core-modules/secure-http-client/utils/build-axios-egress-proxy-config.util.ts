import { type AxiosProxyConfig } from 'axios';

export const buildAxiosEgressProxyConfig = (
  egressProxyUrl: string,
): AxiosProxyConfig => {
  const url = new URL(egressProxyUrl);

  return {
    protocol: url.protocol.slice(0, -1),
    host: url.hostname,
    port: Number(url.port || 80),
    auth: {
      username: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
    },
  };
};
