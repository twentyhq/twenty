import { S3Driver } from 'src/engine/core-modules/file-storage/drivers/s3.driver';

const buildDriver = ({
  region = 'eu-west-3',
  endpoint,
  presignEnabled = true,
  presignEndpoint,
}: {
  region?: string;
  endpoint?: string;
  presignEnabled?: boolean;
  presignEndpoint?: string;
}) =>
  new S3Driver({
    bucketName: 'my-bucket',
    region,
    endpoint,
    presignEnabled,
    presignEndpoint,
    credentials: { accessKeyId: 'access-key-id', secretAccessKey: 'secret' },
    forcePathStyle: true,
  });

describe('S3Driver.getPresignedUrlHostname', () => {
  it('returns null when presigning is not enabled', async () => {
    await expect(
      buildDriver({ presignEnabled: false }).getPresignedUrlHostname(),
    ).resolves.toBeNull();
  });

  it.each([
    {
      title: 'the presigned URL base over the storage endpoint',
      options: {
        endpoint: 'http://minio:9000',
        presignEndpoint: 'https://storage.example.com',
      },
      expectedHostname: 'storage.example.com',
    },
    {
      title: 'the storage endpoint without a presigned URL base',
      options: { endpoint: 'http://minio:9000' },
      expectedHostname: 'minio',
    },
    {
      title: 'the AWS regional endpoint without any endpoint',
      options: {},
      expectedHostname: 's3.eu-west-3.amazonaws.com',
    },
    {
      title: 'the AWS endpoint of another partition',
      options: { region: 'cn-north-1' },
      expectedHostname: 's3.cn-north-1.amazonaws.com.cn',
    },
  ])(
    'returns $title, the host presigned URLs point at',
    async ({ options, expectedHostname }) => {
      const driver = buildDriver(options);
      const presignedUrl = await driver.getPresignedUrl({
        filePath: 'workspace/file.txt',
      });

      await expect(driver.getPresignedUrlHostname()).resolves.toBe(
        expectedHostname,
      );
      expect(new URL(presignedUrl ?? '').hostname).toBe(expectedHostname);
    },
  );
});
