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
      'Name of the FILES field that holds the file, such as "file" on an attachment.',
    ),
  fileId: z
    .string()
    .optional()
    .describe(
      'The fileId of the file to read. Needed only when the field holds several files.',
    ),
});
