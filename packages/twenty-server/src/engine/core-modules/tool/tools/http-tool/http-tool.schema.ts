import { isHttpUrl } from 'twenty-shared/utils';
import { z } from 'zod';

import { normalizeHttpRequestHeaderValues } from 'src/engine/core-modules/tool/tools/http-tool/utils/normalize-http-request-header-values.util';

export const HttpRequestInputZodSchema = z.strictObject({
  url: z
    .string()
    .url()
    .refine(isHttpUrl, { message: 'Only HTTP and HTTPS URLs are allowed' })
    .describe('The URL to make the request to (HTTP or HTTPS only)'),
  method: z
    .enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'])
    .describe('The HTTP method to use'),
  headers: z
    .preprocess(
      normalizeHttpRequestHeaderValues,
      z.record(z.string(), z.string()).optional(),
    )
    .describe('HTTP headers to include in the request'),
  body: z
    .any()
    .optional()
    .describe('Request body for POST, PUT, PATCH requests'),
});
