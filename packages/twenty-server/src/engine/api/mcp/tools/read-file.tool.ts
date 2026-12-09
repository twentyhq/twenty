import { type ToolResultOutput } from '@ai-sdk/provider-utils';
import { z } from 'zod';

import { type McpReadFileInput } from 'src/engine/api/mcp/types/mcp-read-file-input.type';
import { type McpReadFileResult } from 'src/engine/api/mcp/types/mcp-read-file-result.type';

export const READ_FILE_TOOL_NAME = 'read_file';

const readFileInputSchema = z.object({
  objectName: z
    .string()
    .describe(
      'Singular name of the object the record belongs to, such as "attachment".',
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
      'The fileId of the file in that field. Needed only when the field holds several files.',
    ),
  offset: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe(
      'Character to start reading from. Leave it out for the start of the file; for the rest of a long file, pass the offset the previous call gave.',
    ),
});

export const createReadFileTool = (
  readFile: (input: McpReadFileInput) => Promise<McpReadFileResult>,
) => ({
  description:
    'Read a file of a record, from a FILES field such as the "file" field of an attachment. Returns the text of PDF, Word (docx), Excel (xlsx), CSV and other text files, in parts for long files, and returns PNG, JPEG, GIF and WebP images as images.',
  inputSchema: readFileInputSchema,
  execute: ({ offset, ...input }: z.infer<typeof readFileInputSchema>) =>
    readFile({ ...input, offset: offset ?? 0 }),
  toModelOutput: ({
    output,
  }: {
    output: McpReadFileResult;
  }): ToolResultOutput => {
    if (!output.success) {
      return { type: 'json', value: output };
    }

    switch (output.kind) {
      case 'text':
        return {
          type: 'content',
          value: [
            { type: 'text', text: output.message },
            { type: 'text', text: output.text },
          ],
        };
      case 'image':
        return {
          type: 'content',
          value: [
            { type: 'text', text: output.message },
            {
              type: 'file',
              data: { type: 'data', data: output.imageBase64 },
              mediaType: output.mimeType,
            },
          ],
        };
    }
  },
});
