import { FileFolder } from 'twenty-shared/types';

import { type FileService } from 'src/engine/core-modules/file/services/file.service';
import { buildToolInputJsonSchemaOrThrow } from 'src/engine/core-modules/tool-provider/utils/build-tool-input-json-schema-or-throw.util';
import { MAX_SEARCH_OUTPUT_CONTEXT_CHARS } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-context-chars.constant';
import { MAX_SEARCH_OUTPUT_MATCHES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-search-output-matches.constant';
import { SearchOutputTool } from 'src/engine/core-modules/tool/tools/output-navigation-tool/search-output-tool';

const buildSearchOutputTool = (content: string) => {
  const getFileContentById = jest.fn().mockResolvedValue({
    buffer: Buffer.from(content, 'utf-8'),
    mimeType: 'text/plain',
  });

  const searchOutputTool = new SearchOutputTool({
    getFileContentById,
  } as unknown as FileService);

  return { searchOutputTool, getFileContentById };
};

const executionContext = { workspaceId: 'workspace-id' };

const expectedFileRead = {
  fileId: 'file-id',
  workspaceId: 'workspace-id',
  fileFolder: FileFolder.AgentChat,
};

describe('SearchOutputTool', () => {
  it('caps an oversized contextChars to the maximum instead of failing', async () => {
    const padding = MAX_SEARCH_OUTPUT_CONTEXT_CHARS + 1000;
    const content = `${'a'.repeat(padding)}needle${'b'.repeat(padding)}`;

    const { searchOutputTool, getFileContentById } =
      buildSearchOutputTool(content);

    const output = await searchOutputTool.execute(
      {
        fileId: 'file-id',
        pattern: 'needle',
        contextChars: MAX_SEARCH_OUTPUT_CONTEXT_CHARS + 3000,
      },
      executionContext,
    );

    expect(getFileContentById).toHaveBeenCalledTimes(1);
    expect(getFileContentById).toHaveBeenCalledWith(expectedFileRead);
    expect(output).toMatchObject({
      success: true,
      result: {
        matches: [
          {
            context: `…${'a'.repeat(MAX_SEARCH_OUTPUT_CONTEXT_CHARS)}needle${'b'.repeat(MAX_SEARCH_OUTPUT_CONTEXT_CHARS)}…`,
          },
        ],
      },
    });
  });

  it('caps an oversized maxMatches to the maximum instead of failing', async () => {
    const totalMatches = MAX_SEARCH_OUTPUT_MATCHES + 50;
    const content = 'needle '.repeat(totalMatches);

    const { searchOutputTool, getFileContentById } =
      buildSearchOutputTool(content);

    const output = await searchOutputTool.execute(
      {
        fileId: 'file-id',
        pattern: 'needle',
        maxMatches: MAX_SEARCH_OUTPUT_MATCHES + 400,
      },
      executionContext,
    );

    expect(getFileContentById).toHaveBeenCalledTimes(1);
    expect(getFileContentById).toHaveBeenCalledWith(expectedFileRead);
    expect(output).toMatchObject({
      success: true,
      result: { totalMatches, hasMore: true },
    });
    expect(output.result).toHaveProperty(
      'matches.length',
      MAX_SEARCH_OUTPUT_MATCHES,
    );
  });

  it.each([
    { contextChars: -1 },
    { contextChars: 1.5 },
    { contextChars: '200' },
    { maxMatches: 0 },
    { maxMatches: 2.5 },
  ])('still rejects the invalid input %p', async (invalidInput) => {
    const { searchOutputTool, getFileContentById } =
      buildSearchOutputTool('needle');

    const output = await searchOutputTool.execute(
      { fileId: 'file-id', pattern: 'needle', ...invalidInput },
      executionContext,
    );

    expect(getFileContentById).not.toHaveBeenCalled();
    expect(output.success).toBe(false);
    expect(output.message).toBe('Invalid input for search output');
    expect(output.error).toContain(Object.keys(invalidInput)[0]);
  });

  it('states the maximums in the JSON schema shown to the model', () => {
    const jsonSchema = buildToolInputJsonSchemaOrThrow({
      toolName: 'search_output',
      inputSchema: buildSearchOutputTool('').searchOutputTool.inputSchema,
    }) as {
      properties: Record<string, { description: string }>;
    };

    expect(jsonSchema.properties.contextChars.description).toContain(
      `max ${MAX_SEARCH_OUTPUT_CONTEXT_CHARS}`,
    );
    expect(jsonSchema.properties.maxMatches.description).toContain(
      `max ${MAX_SEARCH_OUTPUT_MATCHES}`,
    );
  });
});
