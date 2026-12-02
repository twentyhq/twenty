import { connect, type Socket } from 'node:net';

const UPSTREAM_CONNECT_TIMEOUT_MS = 10_000;

export const connectUpstream = ({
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
