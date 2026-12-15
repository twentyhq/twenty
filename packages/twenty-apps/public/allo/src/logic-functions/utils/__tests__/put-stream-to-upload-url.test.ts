import assert from 'node:assert';
import { createServer, type Server } from 'node:http';

import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { putStreamToUploadUrlOrThrow } from 'src/logic-functions/utils/put-stream-to-upload-url.util';

const servers: Server[] = [];

const startUploadServer = async (status: number) => {
  const received: { body: Buffer; contentType?: string } = {
    body: Buffer.alloc(0),
  };
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];

    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      received.body = Buffer.concat(chunks);
      received.contentType = request.headers['content-type'];
      response.writeHead(status).end();
    });
  });

  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  const address = server.address();

  assert(isDefined(address) && !isString(address));

  return { received, uploadUrl: `http://127.0.0.1:${address.port}/upload` };
};

const startServer = async (
  handleRequest: Parameters<typeof createServer>[1],
) => {
  const server = createServer(handleRequest);

  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  const address = server.address();

  assert(isDefined(address) && !isString(address));

  return `http://127.0.0.1:${address.port}/upload`;
};

const buildStalledBody = (cancel: () => void) =>
  new ReadableStream<Uint8Array>({
    start: (controller) => controller.enqueue(new Uint8Array([1])),
    pull: () => new Promise<void>(() => undefined),
    cancel,
  });

const upload = (uploadUrl: string) =>
  putStreamToUploadUrlOrThrow({
    body: new Blob(['recording-bytes']).stream(),
    sizeBytes: 15,
    uploadUrl,
    contentType: 'audio/mpeg',
    signal: AbortSignal.timeout(5_000),
  });

describe('putStreamToUploadUrlOrThrow', () => {
  afterEach(async () => {
    await Promise.all(
      servers
        .splice(0)
        .map((server) => new Promise((resolve) => server.close(resolve))),
    );
  });

  it('should stream the body to the upload address', async () => {
    const { received, uploadUrl } = await startUploadServer(200);

    await upload(uploadUrl);

    expect(received.body.toString()).toBe('recording-bytes');
    expect(received.contentType).toBe('audio/mpeg');
  });

  it('should fail when the upload is refused', async () => {
    const { uploadUrl } = await startUploadServer(403);

    await expect(upload(uploadUrl)).rejects.toThrow('HTTP 403');
  });

  it('should cancel a stalled download when the signal aborts', async () => {
    const uploadUrl = await startServer((request) => request.resume());
    const cancel = vi.fn();

    await expect(
      putStreamToUploadUrlOrThrow({
        body: buildStalledBody(cancel),
        sizeBytes: 15,
        uploadUrl,
        contentType: 'audio/mpeg',
        signal: AbortSignal.timeout(50),
      }),
    ).rejects.toThrow();
    expect(cancel).toHaveBeenCalled();
  });

  it('should cancel a stalled download when the upload is refused early', async () => {
    const uploadUrl = await startServer((_request, response) =>
      response.writeHead(403).end(),
    );
    const cancel = vi.fn();

    await expect(
      putStreamToUploadUrlOrThrow({
        body: buildStalledBody(cancel),
        sizeBytes: 15,
        uploadUrl,
        contentType: 'audio/mpeg',
        signal: AbortSignal.timeout(5_000),
      }),
    ).rejects.toThrow('HTTP 403');
    expect(cancel).toHaveBeenCalled();
  });
});
