import { type FileService } from 'src/engine/core-modules/file/services/file.service';
import { ExtractJsonPathsTool } from 'src/engine/core-modules/tool/tools/output-navigation-tool/extract-json-paths-tool';

jest.mock('src/engine/core-modules/file/services/file.service', () => ({
  FileService: class {},
}));

const extract = (paths: string[]) => {
  const tool = new ExtractJsonPathsTool({
    getFileContentById: jest.fn().mockResolvedValue({
      buffer: Buffer.from(
        JSON.stringify({ total: 4, owner: null, contacts: [] }),
      ),
      mimeType: 'application/json',
    }),
  } as unknown as FileService);

  return tool.execute(
    { fileId: 'file-id', paths },
    { workspaceId: 'workspace-id' },
  );
};

describe('ExtractJsonPathsTool', () => {
  it('keeps resolved values and names only the paths that need correction', async () => {
    const output = await extract([
      '$.total',
      '$.owner',
      '$.contacts',
      '$.missing',
    ]);

    expect(output.success).toBe(true);
    expect(output.message).toContain(
      'Extracted 3/4 paths. Unresolved: $.missing.',
    );
    expect(output.message).toContain('retry only the corrected paths');
    expect(output.result).toEqual({
      results: [
        { path: '$.total', value: 4 },
        { path: '$.owner', value: null },
        { path: '$.contacts', value: [] },
        { path: '$.missing', error: expect.stringContaining('not found') },
      ],
    });
  });

  it('does not suggest retries for valid empty values', async () => {
    const output = await extract(['$.owner', '$.contacts']);

    expect(output.success).toBe(true);
    expect(output.message).toBe('Extracted 2/2 paths.');
  });

  it('bounds the summary without dropping any unresolved result', async () => {
    const paths = Array.from(
      { length: 10 },
      (_, index) => `$.${'x'.repeat(490)}${index}`,
    );
    const output = await extract(['$.total', ...paths]);

    expect(output.message).toContain('more in results');
    expect(output.message).not.toContain(paths[9]);
    expect(output.result).toMatchObject({
      results: expect.arrayContaining(
        paths.map((path) => ({ path, error: expect.any(String) })),
      ),
    });
  });

  it('still fails when every path is unresolved', async () => {
    const output = await extract(['$.wrong', '$.contacts[2]']);

    expect(output.success).toBe(false);
    expect(output.error).toContain('$.wrong');
    expect(output.error).toContain('$.contacts[2]');
  });
});
