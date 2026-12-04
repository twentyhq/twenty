import { connect, type Socket } from 'node:net';

import { isDefined } from 'twenty-shared/utils';

const UPSTREAM_CONNECT_TIMEOUT_MS = 10_000;
const MAX_UPSTREAM_ADDRESS_ATTEMPTS = 3;

const connectToAddress = ({
  address,
  port,
}: {
  address: string;
  port: number;
}): Promise<Socket | null> =>
  new Promise((resolve) => {
    const upstreamSocket = connect({ host: address, port });
    const onCloseBeforeConnect = () => resolve(null);

    upstreamSocket.setTimeout(UPSTREAM_CONNECT_TIMEOUT_MS, () =>
      upstreamSocket.destroy(),
    );
    upstreamSocket.on('error', () => upstreamSocket.destroy());
    upstreamSocket.once('close', onCloseBeforeConnect);
    upstreamSocket.once('connect', () => {
      upstreamSocket.setTimeout(0);
      upstreamSocket.off('close', onCloseBeforeConnect);
      resolve(upstreamSocket);
    });
  });

export const connectUpstream = async ({
  addresses,
  port,
}: {
  addresses: string[];
  port: number;
}): Promise<{ socket: Socket; address: string } | null> => {
  for (const address of addresses.slice(0, MAX_UPSTREAM_ADDRESS_ATTEMPTS)) {
    const socket = await connectToAddress({ address, port });

    if (isDefined(socket)) {
      return { socket, address };
    }
  }

  return null;
};
