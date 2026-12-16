import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { LambdaAwsClientService } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/services/lambda-aws-client.service';
import { getBucketSpecificUploadHostOrThrow } from 'src/engine/core-modules/logic-function/logic-function-drivers/drivers/lambda/utils/get-bucket-specific-upload-host-or-throw.util';
import { LogicFunctionException } from 'src/engine/metadata-modules/logic-function/logic-function.exception';

// Signs locally with the server's own S3 client setup, so this pins the hosts it produces.
const generatePresignedUploadUrl = ({
  bucket,
  region,
}: {
  bucket: string;
  region: string;
}) =>
  new LambdaAwsClientService({
    region,
    lambdaRole: 'arn:aws:iam::123456789012:role/fixture',
    layerBucket: bucket,
    layerBucketRegion: region,
    resourceNamespace: 'fixture',
    credentials: { accessKeyId: 'fixture', secretAccessKey: 'fixture' },
    cacheStorageService: {} as CacheStorageService,
  }).generatePresignedUploadUrl('lambda-layers/fixture.zip');

describe('getBucketSpecificUploadHostOrThrow', () => {
  it.each([
    ['twenty-layers', 'eu-west-3'],
    ['twenty-layers', 'us-east-1'],
  ])(
    'allows the host of bucket %s in %s, which serves only that bucket',
    async (bucket, region) => {
      expect(
        getBucketSpecificUploadHostOrThrow({
          uploadUrl: await generatePresignedUploadUrl({ bucket, region }),
          bucket,
        }),
      ).toBe(`${bucket}.s3.${region}.amazonaws.com`);
    },
  );

  it.each(['twenty.layers', 'Twenty_Layers'])(
    'refuses the regional host that bucket %s is uploaded to',
    async (bucket) => {
      const uploadUrl = await generatePresignedUploadUrl({
        bucket,
        region: 'eu-west-3',
      });

      expect(new URL(uploadUrl).hostname).toBe('s3.eu-west-3.amazonaws.com');
      expect(() =>
        getBucketSpecificUploadHostOrThrow({ uploadUrl, bucket }),
      ).toThrow(LogicFunctionException);
    },
  );
});
