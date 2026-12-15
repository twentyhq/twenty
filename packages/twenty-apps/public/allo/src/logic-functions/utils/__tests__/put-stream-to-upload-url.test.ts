import { createServer, type Server } from 'node:http';

import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-sdk/utils';
import { afterEach, describe, expect, it } from 'vitest';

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

  if (!isDefined(address) || isString(address)) {
    throw new Error('The upload server has no port');
  }

  return { received, uploadUrl: `http://127.0.0.1:${address.port}/upload` };
};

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
});
