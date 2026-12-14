import { createHash } from 'crypto';

import { DeleteObjectsCommand, PutObjectCommand, S3 } from '@aws-sdk/client-s3';

import { addS3ContentMd5Middleware } from 'src/engine/core-modules/file-storage/utils/add-s3-content-md5-middleware.util';

type CapturedRequest = {
  headers: Record<string, string>;
  body: string | Uint8Array;
};

class RequestCapturedError extends Error {}

const buildClientCapturingRequests = () => {
  const capturedRequests: CapturedRequest[] = [];

  const s3Client = new S3({
    region: 'us-east-1',
    endpoint: 'https://s3.example.com',
    forcePathStyle: true,
    credentials: { accessKeyId: 'test', secretAccessKey: 'test' },
  });

  addS3ContentMd5Middleware(s3Client);

  s3Client.middlewareStack.add(
    () => async (args) => {
      capturedRequests.push(args.request as CapturedRequest);

      throw new RequestCapturedError();
    },
    { step: 'finalizeRequest', name: 'captureRequest', priority: 'low' },
  );

  return { s3Client, capturedRequests };
};

describe('addS3ContentMd5Middleware', () => {
  it('should send the Content-MD5 of the body on DeleteObjects, next to the SDK checksum', async () => {
    const { s3Client, capturedRequests } = buildClientCapturingRequests();

    await expect(
      s3Client.send(
        new DeleteObjectsCommand({
          Bucket: 'test-bucket',
          Delete: { Objects: [{ Key: 'folder/a.js' }, { Key: 'folder/b.js' }] },
        }),
      ),
    ).rejects.toBeInstanceOf(RequestCapturedError);

    const [{ headers, body }] = capturedRequests;

    expect(headers['content-md5']).toBe(
      createHash('md5').update(body).digest('base64'),
    );
    expect(headers['x-amz-checksum-crc32']).toBeDefined();
  });

  it('should leave other commands untouched', async () => {
    const { s3Client, capturedRequests } = buildClientCapturingRequests();

    await expect(
      s3Client.send(
        new PutObjectCommand({
          Bucket: 'test-bucket',
          Key: 'folder/a.js',
          Body: 'content',
        }),
      ),
    ).rejects.toBeInstanceOf(RequestCapturedError);

    expect(capturedRequests[0].headers['content-md5']).toBeUndefined();
  });
});
