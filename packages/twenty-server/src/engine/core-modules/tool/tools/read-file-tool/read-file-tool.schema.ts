import { z } from 'zod';

export const ReadFileInputZodSchema = z.object({
  objectName: z
    .string()
    .describe(
      'Singular name of the object of the record that holds the file, such as "attachment".',
    ),
  recordId: z.string().describe('Id of the record that holds the file.'),
  fieldName: z
    .string()
    .describe(
      'Name of the field that holds the file, such as "file" on an attachment or "bodyV2" on a note.',
    ),
  fileId: z.string().describe('The fileId of the file to read.'),
  offset: z
    .number()
    .int()
    .nonnegative()
    .optional()
    .describe(
      'Number of characters of text to skip. To read the next part of a long file, pass the nextOffset of the previous part (default 0).',
    ),
});
