import { z } from 'zod';

export const ReadFileInputZodSchema = z.strictObject({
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
    .min(0)
    .optional()
    .describe(
      'Where to continue reading a file read as text: the nextOffset of the previous part.',
    ),
  sheetName: z
    .string()
    .optional()
    .describe(
      'Excel sheet to continue reading from: the nextSheetName of the previous part.',
    ),
});
