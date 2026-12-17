import { z } from 'zod';

import { EXTRACT_JSON_PATHS_MAX_PATH_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/extract-json-paths-max-path-length.constant';

export const ExtractJsonPathsInputZodSchema = z.strictObject({
  fileId: z
    .string()
    .describe(
      'ID of the spilled output file to read (the outputRef.fileId returned when a tool result was too large to inline).',
    ),
  paths: z
    .array(
      z
        .string()
        .max(EXTRACT_JSON_PATHS_MAX_PATH_LENGTH)
        .regex(/^\$/, 'Each path must start with "$"'),
    )
    .min(1)
    .max(20)
    .describe(
      'JSONPath-lite expressions to extract in a single pass over the file, e.g. ["$.failedStepLogs["step-id"].entries[0:5]", "$.status"]. Each supports dot notation, bracket keys, array index, slicing [start:end] and a single-level wildcard [*]. A wildcard skips children that lack the rest of the path, so two wildcard paths may not line up by index. Filters and recursive descent are not supported (use code_interpreter for those). All paths share the same maxItems and maxDepth, and each is resolved independently so one failing path does not discard the others.',
    ),
  maxItems: z
    .number()
    .int()
    .positive()
    .max(200)
    .optional()
    .describe('Maximum array items to return per array (default 20).'),
  maxDepth: z
    .number()
    .int()
    .positive()
    .max(10)
    .optional()
    .describe(
      'Maximum nesting depth before deeper structures are replaced with type markers (default 5).',
    ),
});
