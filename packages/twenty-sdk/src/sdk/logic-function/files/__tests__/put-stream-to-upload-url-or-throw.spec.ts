import assert from 'node:assert';
import { createServer, type Server } from 'node:http';

import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { vi } from 'vitest';

import { putStreamToUploadUrlOrThrow } from '@/sdk/logic-function/files/put-stream-to-upload-url-or-throw';
import { UploadFailedError } from '@/sdk/logic-function/files/errors/upload-failed.error';

const servers: Server[] = [];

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

const startUploadServer = async (status: number) => {
  const received: { body: string; contentType?: string } = { body: '' };
  const uploadUrl = await startServer((request, response) => {
    const chunks: Buffer[] = [];

    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      received.body = Buffer.concat(chunks).toString();
      received.contentType = request.headers['content-type'];
      response.writeHead(status).end();
    });
  });

  return { received, uploadUrl };
};

const buildStalledBody = (cancel: () => void) =>
  new ReadableStream<Uint8Array>({
    start: (controller) => controller.enqueue(new Uint8Array([1])),
    pull: () => new Promise<void>(() => undefined),
    cancel,
  });

const upload = (uploadUrl: string) =>
  putStreamToUploadUrlOrThrow({
    body: new Blob(['file-bytes']).stream(),
    sizeBytes: 10,
    uploadUrl,
    contentType: 'audio/mpeg',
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

    expect(received).toEqual({ body: 'file-bytes', contentType: 'audio/mpeg' });
  });

  it('should report the bytes uploaded so far', async () => {
    const { uploadUrl } = await startUploadServer(200);
    const onProgress = vi.fn();
    const encoder = new TextEncoder();

    await putStreamToUploadUrlOrThrow({
      body: new ReadableStream<Uint8Array>({
        start: (controller) => {
          controller.enqueue(encoder.encode('file-'));
          controller.enqueue(encoder.encode('bytes'));
          controller.close();
        },
      }),
      sizeBytes: 10,
      uploadUrl,
      contentType: 'audio/mpeg',
      onProgress,
    });

    expect(onProgress.mock.calls).toEqual([[5], [10]]);
  });

  it('should throw an UploadFailedError when the upload is refused', async () => {
    const { uploadUrl } = await startUploadServer(403);

    await expect(upload(uploadUrl)).rejects.toThrow(
      new UploadFailedError({ statusCode: 403 }),
    );
  });

  it('should cancel a stalled download when the signal aborts', async () => {
    const uploadUrl = await startServer((request) => request.resume());
    const cancel = vi.fn();
    const abortController = new AbortController();

    setTimeout(() => abortController.abort(), 50);

    await expect(
      putStreamToUploadUrlOrThrow({
        body: buildStalledBody(cancel),
        sizeBytes: 10,
        uploadUrl,
        contentType: 'audio/mpeg',
        signal: abortController.signal,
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
        sizeBytes: 10,
        uploadUrl,
        contentType: 'audio/mpeg',
      }),
    ).rejects.toThrow(new UploadFailedError({ statusCode: 403 }));
    expect(cancel).toHaveBeenCalled();
  });
});
