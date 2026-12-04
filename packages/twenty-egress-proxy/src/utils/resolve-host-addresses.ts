import { resolve4, resolve6 } from 'node:dns/promises';
import { isIP } from 'node:net';

// dns.lookup would queue every tunnel on the libuv threadpool; IPv4 first since the proxy may lack an IPv6 route.
export const resolveHostAddresses = async (
  hostname: string,
): Promise<string[]> => {
  if (isIP(hostname) !== 0) {
    return [hostname];
  }

  const results = await Promise.allSettled([
    resolve4(hostname),
    resolve6(hostname),
  ]);

  return results.flatMap((result) =>
    result.status === 'fulfilled' ? result.value : [],
  );
};
