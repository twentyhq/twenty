import { type ToolResultOutput } from '@ai-sdk/provider-utils';
import { z } from 'zod';

import { type McpReadFileResult } from 'src/engine/api/mcp/types/mcp-read-file-result.type';

export const READ_FILE_TOOL_NAME = 'read_file';

const readFileInputSchema = z.object({
  url: z
    .string()
    .describe(
      'The signed url of the file, exactly as returned in a files field or attachment of a record.',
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
  readFile: (input: {
    url: string;
    offset: number;
  }) => Promise<McpReadFileResult>,
) => ({
  description:
    'Read a file attached to a record, such as a files field or an attachment. Pass the signed url returned with the record. Returns the text of PDF, Word (docx), Excel (xlsx), CSV and other text files, in parts for long files, and returns PNG, JPEG, GIF and WebP images as images.',
  inputSchema: readFileInputSchema,
  execute: ({ url, offset }: z.infer<typeof readFileInputSchema>) =>
    readFile({ url, offset: offset ?? 0 }),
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
