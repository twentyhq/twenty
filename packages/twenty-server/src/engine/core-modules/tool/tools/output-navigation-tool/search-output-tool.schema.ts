import { z } from 'zod';

import { DEFAULT_SEARCH_OUTPUT_CONTEXT_CHARS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/default-search-output-context-chars.constant';
import { DEFAULT_SEARCH_OUTPUT_MAX_MATCHES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/default-search-output-max-matches.constant';
import { MAX_SEARCH_OUTPUT_CONTEXT_CHARS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-context-chars.constant';
import { MAX_SEARCH_OUTPUT_MATCHES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-matches.constant';

export const SearchOutputInputZodSchema = z.strictObject({
  fileId: z
    .string()
    .describe(
      'ID of the spilled output file to search (the outputRef.fileId returned when a tool result was too large to inline).',
    ),
  pattern: z
    .string()
    .min(1)
    .describe(
      'Text or regular expression to search for. Treated as a regular expression when valid, otherwise as a literal string. Matched against the raw file text.',
    ),
  maxMatches: z
    .number()
    .int()
    .positive()
    .optional()
    .describe(
      `Maximum number of occurrences to return (default ${DEFAULT_SEARCH_OUTPUT_MAX_MATCHES}, max ${MAX_SEARCH_OUTPUT_MATCHES}). Larger values are capped to the max; use offset to page through the rest.`,
    ),
  offset: z
    .number()
    .int()
    .nonnegative()
    .optional()
    .describe(
      'Number of occurrences to skip before returning results, for stateless pagination (default 0).',
    ),
  contextChars: z
    .number()
    .int()
    .nonnegative()
    .optional()
    .describe(
      `Number of characters of context to include before and after each occurrence (default ${DEFAULT_SEARCH_OUTPUT_CONTEXT_CHARS}, max ${MAX_SEARCH_OUTPUT_CONTEXT_CHARS}). Larger values are capped to the max.`,
    ),
});
