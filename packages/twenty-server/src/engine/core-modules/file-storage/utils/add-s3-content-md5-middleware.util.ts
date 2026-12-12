import { createHash } from 'crypto';

import { type S3 } from '@aws-sdk/client-s3';
import { isObject, isString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';

const CONTENT_MD5_HEADER = 'content-md5';

// The SDK only sends a CRC32 checksum on these since 3.729, which some
// S3-compatible backends (older Ceph RGW, UpCloud) reject without Content-MD5.
const COMMANDS_REQUIRING_CONTENT_MD5 = new Set(['DeleteObjectsCommand']);

type HttpRequestWithHeaders = {
  headers: Record<string, string>;
  body?: unknown;
};

const isHttpRequestWithHeaders = (
  request: unknown,
): request is HttpRequestWithHeaders =>
  isObject(request) && 'headers' in request && isObject(request.headers);

const computeContentMd5 = (body: string | Uint8Array): string | null => {
  try {
    return createHash('md5').update(body).digest('base64');
  } catch {
    // MD5 is unavailable in FIPS mode, and AWS S3 itself doesn't need it.
    return null;
  }
};

// Every S3 implementation accepts Content-MD5, so it is always sent rather than opt-in.
// https://github.com/aws/aws-sdk-js-v3/blob/main/supplemental-docs/MD5_FALLBACK.md
export const addS3ContentMd5Middleware = (s3Client: S3) => {
  s3Client.middlewareStack.add(
    (next, context) => async (args) => {
      const { request } = args;

      if (
        !COMMANDS_REQUIRING_CONTENT_MD5.has(context.commandName ?? '') ||
        !isHttpRequestWithHeaders(request) ||
        isDefined(request.headers[CONTENT_MD5_HEADER])
      ) {
        return next(args);
      }

      const { body } = request;

      if (!isString(body) && !(body instanceof Uint8Array)) {
        return next(args);
      }

      const contentMd5 = computeContentMd5(body);

      if (isDefined(contentMd5)) {
        request.headers[CONTENT_MD5_HEADER] = contentMd5;
      }

      return next(args);
    },
    { step: 'build', name: 's3ContentMd5Middleware', priority: 'low' },
  );
};
