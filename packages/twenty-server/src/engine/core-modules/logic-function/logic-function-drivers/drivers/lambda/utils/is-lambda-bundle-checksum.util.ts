const LAMBDA_BUNDLE_CHECKSUM_REGEX = /^(?:[a-f0-9]{32}|[a-f0-9]{64})$/;

// The app author declares the checksum, md5 today, and it becomes a file path in the Lambda.
export const isLambdaBundleChecksum = (
  checksum: string | null,
): checksum is string =>
  checksum !== null && LAMBDA_BUNDLE_CHECKSUM_REGEX.test(checksum);
