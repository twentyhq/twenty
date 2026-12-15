import { createServer, type Server } from 'node:http';

import { isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

import { putStreamToUploadUrlOrThrow } from '@/sdk/logic-function/files/put-stream-to-upload-url-or-throw';
import { UploadFailedError } from '@/sdk/logic-function/files/errors/upload-failed.error';

const servers: Server[] = [];

const startUploadServer = async (status: number) => {
  const received: { body: string; contentType?: string } = { body: '' };
  const server = createServer((request, response) => {
    const chunks: Buffer[] = [];

    request.on('data', (chunk: Buffer) => chunks.push(chunk));
    request.on('end', () => {
      received.body = Buffer.concat(chunks).toString();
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

  it('should throw an UploadFailedError when the upload is refused', async () => {
    const { uploadUrl } = await startUploadServer(403);

    await expect(upload(uploadUrl)).rejects.toThrow(
      new UploadFailedError({ statusCode: 403 }),
    );
  });
});
