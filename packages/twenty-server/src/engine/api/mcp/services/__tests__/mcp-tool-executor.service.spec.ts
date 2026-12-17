import { Test } from '@nestjs/testing';

import { type McpUiToolMeta } from '@modelcontextprotocol/ext-apps';
import { jsonSchema, tool } from 'ai';
import { MCP_APP_VIEW_ONLY_RESULT_META_KEY } from 'twenty-shared/application';

import { McpToolExecutorService } from 'src/engine/api/mcp/services/mcp-tool-executor.service';
import {
  FileTextExtractionException,
  FileTextExtractionExceptionCode,
} from 'src/engine/core-modules/file-text-extraction/exceptions/file-text-extraction.exception';
import { FileTextExtractionService } from 'src/engine/core-modules/file-text-extraction/services/file-text-extraction.service';
import { type FileTextPart } from 'src/engine/core-modules/file-text-extraction/types/file-text-part.type';
import { FileService } from 'src/engine/core-modules/file/services/file.service';
import { MetricsService } from 'src/engine/core-modules/metrics/metrics.service';

const CONTRACT_PDF_FILE = { id: 'file-id', size: 1024 };

const callTool = async ({
  result,
  uiMeta,
  extractFileTextPart = jest.fn(),
}: {
  result: unknown;
  uiMeta?: McpUiToolMeta;
  extractFileTextPart?: jest.Mock<Promise<FileTextPart>>;
}) => {
  const moduleRef = await Test.createTestingModule({
    providers: [
      McpToolExecutorService,
      {
        provide: MetricsService,
        useValue: { incrementCounterBy: jest.fn(), recordHistogram: jest.fn() },
      },
      {
        provide: FileService,
        useValue: {
          getFileBySignedUrl: jest.fn().mockResolvedValue(CONTRACT_PDF_FILE),
        },
      },
      {
        provide: FileTextExtractionService,
        useValue: { extractFileTextPart },
      },
    ],
  }).compile();

  return moduleRef.get(McpToolExecutorService).handleToolCall({
    toolSet: {
      open_session: {
        ...tool({
          inputSchema: jsonSchema({ type: 'object' }),
          execute: async () => result,
        }),
        annotations: {
          readOnlyHint: true,
          openWorldHint: false,
          destructiveHint: false,
        },
      },
    },
    toolName: 'open_session',
    toolArguments: {},
    workspaceId: 'workspace-id',
    uiMeta,
  });
};

describe('McpToolExecutorService.handleToolCall', () => {
  it('should give the model the result as text only when the tool has no view', async () => {
    const callResult = await callTool({ result: { rows: 3 } });

    expect(callResult.content).toEqual([{ type: 'text', text: '{"rows":3}' }]);
    expect(callResult.structuredContent).toBeUndefined();
  });

  it('should give the result to both the model and the view of a tool with a view', async () => {
    const callResult = await callTool({
      result: { rows: 3 },
      uiMeta: { resourceUri: 'ui://front-components/1' },
    });

    expect(callResult.content).toEqual([{ type: 'text', text: '{"rows":3}' }]);
    expect(callResult.structuredContent).toEqual({ rows: 3 });
  });

  it('should keep an app-only tool result out of the text and structured content', async () => {
    const callResult = await callTool({
      result: { token: 'secret-token' },
      uiMeta: { visibility: ['app'] },
    });

    expect(JSON.stringify(callResult.content)).not.toContain('secret-token');
    expect(callResult.structuredContent).toBeUndefined();
    expect(callResult._meta).toEqual({
      [MCP_APP_VIEW_ONLY_RESULT_META_KEY]: { token: 'secret-token' },
    });
  });

  it('should still describe a failure in the text content', async () => {
    const callResult = await callTool({
      result: { success: false, error: 'Front component not found' },
      uiMeta: { visibility: ['app'] },
    });

    expect(callResult.isError).toBe(true);
    expect(JSON.stringify(callResult.content)).toContain(
      'Front component not found',
    );
  });

  describe('with a file for the model that is not an image', () => {
    const readFileResult = {
      modelInputFile: {
        url: 'https://files.example.com/contract.pdf',
        filename: 'contract.pdf',
        mediaType: 'application/pdf',
        textOffset: 2,
      },
    };

    it('should give the model the text of the file from the requested offset', async () => {
      const extractFileTextPart = jest
        .fn()
        .mockResolvedValue({ text: '[Page 3 of 9]\nTerms' });

      const callResult = await callTool({
        result: readFileResult,
        extractFileTextPart,
      });

      expect(extractFileTextPart).toHaveBeenCalledWith({
        file: CONTRACT_PDF_FILE,
        workspaceId: 'workspace-id',
        offset: 2,
      });
      expect(callResult.content[1]).toEqual({
        type: 'text',
        text: '[Page 3 of 9]\nTerms',
      });
    });

    it('should tell the model how to read the rest of a long file', async () => {
      const callResult = await callTool({
        result: readFileResult,
        extractFileTextPart: jest
          .fn()
          .mockResolvedValue({ text: '[Page 3 of 9]\nTerms', nextOffset: 5 }),
      });

      expect(callResult.content[1]).toEqual({
        type: 'text',
        text: '[Page 3 of 9]\nTerms\n\n[contract.pdf continues: call read_file again with offset 5]',
      });
    });

    it('should tell the model why the text could not be read', async () => {
      const callResult = await callTool({
        result: readFileResult,
        extractFileTextPart: jest
          .fn()
          .mockRejectedValue(
            new FileTextExtractionException(
              'The file has no text, it may be a scan',
              FileTextExtractionExceptionCode.FILE_HAS_NO_TEXT,
            ),
          ),
      });

      expect(callResult.content[1]).toEqual({
        type: 'text',
        text: 'The text of contract.pdf could not be read: The file has no text, it may be a scan',
      });
    });
  });
});
