import { lookup } from 'node:dns/promises';

import { importEgressProxyTokenKey } from 'twenty-shared/logic-function';
import { isNonEmptyString } from 'twenty-shared/utils';

import { createEgressProxyServer } from './create-egress-proxy-server';
import { isPublicAddress } from './utils/is-public-address';
import { writeLogEvent } from './utils/write-log-event';

const DEFAULT_PORT = 3128;
const TLS_PORT = 443;

const tokenPublicKey = process.env.EGRESS_PROXY_TOKEN_PUBLIC_KEY;

if (!isNonEmptyString(tokenPublicKey)) {
  throw new Error('EGRESS_PROXY_TOKEN_PUBLIC_KEY is required');
}

createEgressProxyServer({
  tokenPublicKey: await importEgressProxyTokenKey({
    key: tokenPublicKey,
    usage: 'verify',
  }),
  allowedPort: TLS_PORT,
  lookupAddresses: async (hostname) =>
    (await lookup(hostname, { all: true })).map(({ address }) => address),
  isAllowedAddress: isPublicAddress,
  log: writeLogEvent,
}).listen(Number(process.env.EGRESS_PROXY_PORT ?? DEFAULT_PORT));
