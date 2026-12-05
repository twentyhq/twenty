import 'tsconfig-paths/register';

// TEMPORARY diagnostic for the shard 21 hang, reverted once the handle is found
const describeActiveHandles = () =>
  (
    process as unknown as { _getActiveHandles: () => object[] }
  )._getActiveHandles().map((handle) => {
    const name = handle.constructor?.name ?? typeof handle;
    const socket = handle as {
      remoteAddress?: string;
      remotePort?: number;
      localPort?: number;
    };
    const child = handle as { spawnargs?: string[]; pid?: number };

    if (Array.isArray(child.spawnargs)) {
      return `${name} pid=${child.pid} ${child.spawnargs.join(' ')}`;
    }

    return `${name} remote=${socket.remoteAddress}:${socket.remotePort} local=${socket.localPort}`;
  });

export default async () => {
  await global.app.close();
  await global.testDataSource.destroy();

  setTimeout(() => {
    process.stdout.write(
      `[open-handles-diagnostic] ${JSON.stringify(describeActiveHandles(), null, 2)}\n`,
    );
  }, 3000).unref();
};
