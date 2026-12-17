import { z } from 'zod';

import { type FileTextExtractionHandlerResult } from 'src/engine/core-modules/file-text-extraction/types/file-text-extraction-handler-result.type';

export const fileTextExtractionHandlerResultSchema: z.ZodType<FileTextExtractionHandlerResult> =
  z.discriminatedUnion('success', [
    z.object({
      success: z.literal(true),
      part: z.object({
        text: z.string(),
        nextOffset: z.number().optional(),
        nextSheetName: z.string().optional(),
      }),
    }),
    z.object({
      success: z.literal(false),
      errorCode: z.enum([
        'UNSUPPORTED_FILE_TYPE',
        'FILE_TOO_LARGE',
        'FILE_DOWNLOAD_FAILED',
        'FILE_HAS_NO_TEXT',
        'FILE_CONTENT_UNREADABLE',
        'OFFSET_OUT_OF_RANGE',
        'SHEET_NOT_FOUND',
      ]),
      errorMessage: z.string(),
    }),
  ]);
