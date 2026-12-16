import { describe, expect, it } from 'vitest';

import { resolveMediaUploadUrl } from 'src/logic-functions/domain/resolve-media-upload-url.util';

const ISSUED_UPLOAD_URL =
  'https://crm.example.com/file-upload/6a1f0c52-8a0e-4b8e-9f43-1f7f3c2d9e10?token=abc.def.ghi';

describe('resolveMediaUploadUrl', () => {
  it('keeps the issued upload URL when the server has no internal URL', () => {
    expect(
      resolveMediaUploadUrl({
        issuedUploadUrl: ISSUED_UPLOAD_URL,
        apiUrl: 'https://crm.example.com',
        internalApiUrl: undefined,
      }),
    ).toBe(ISSUED_UPLOAD_URL);
  });

  it('sends the upload to the internal URL, keeping the issued path and token', () => {
    expect(
      resolveMediaUploadUrl({
        issuedUploadUrl: ISSUED_UPLOAD_URL,
        apiUrl: 'https://crm.example.com',
        internalApiUrl: 'http://twenty-server:3000',
      }),
    ).toBe(
      'http://twenty-server:3000/file-upload/6a1f0c52-8a0e-4b8e-9f43-1f7f3c2d9e10?token=abc.def.ghi',
    );
  });

  it('keeps a storage provider upload URL, such as a presigned S3 URL', () => {
    const presignedS3UploadUrl =
      'https://bucket.s3.eu-central-1.amazonaws.com/workspace/files/recording.mp4?X-Amz-Signature=abc';

    expect(
      resolveMediaUploadUrl({
        issuedUploadUrl: presignedS3UploadUrl,
        apiUrl: 'https://crm.example.com',
        internalApiUrl: 'http://twenty-server:3000',
      }),
    ).toBe(presignedS3UploadUrl);
  });

  it('does not rewrite a host that only shares a prefix with the server URL', () => {
    const lookalikeUploadUrl =
      'https://crm.example.com.evil.test/file-upload/6a1f0c52?token=abc';

    expect(
      resolveMediaUploadUrl({
        issuedUploadUrl: lookalikeUploadUrl,
        apiUrl: 'https://crm.example.com',
        internalApiUrl: 'http://twenty-server:3000',
      }),
    ).toBe(lookalikeUploadUrl);
  });
});
