import {
  LogicFunctionException,
  LogicFunctionExceptionCode,
} from 'src/engine/metadata-modules/logic-function/logic-function.exception';

// A path-style host serves every bucket in its region, so allowing it would let a lockfile fetch from any of them.
export const getBucketSpecificUploadHostOrThrow = ({
  uploadUrl,
  bucket,
}: {
  uploadUrl: string;
  bucket: string;
}): string => {
  const { hostname } = new URL(uploadUrl);

  if (!hostname.startsWith(`${bucket}.`)) {
    throw new LogicFunctionException(
      'Cannot install dependencies through the egress proxy: the layer bucket has no host of its own. Use a bucket name without dots.',
      LogicFunctionExceptionCode.LOGIC_FUNCTION_LAYER_BUILD_FAILED,
    );
  }

  return hostname;
};
