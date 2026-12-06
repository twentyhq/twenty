import { type FileService } from 'src/engine/core-modules/file/services/file.service';
import { ExtractJsonPathsTool } from 'src/engine/core-modules/tool/tools/output-navigation-tool/extract-json-paths-tool';
import { type ToolExecutionContext } from 'src/engine/core-modules/tool/types/tool-execution-context.type';

const spilledOutput = {
  success: true,
  message: 'Found 2 records',
  result: { records: [{ id: 'first' }, { id: 'second', city: 'Paris' }] },
};

const buildTool = () =>
  new ExtractJsonPathsTool({
    getFileContentById: async () => ({
      buffer: Buffer.from(JSON.stringify(spilledOutput)),
      mimeType: 'application/json',
    }),
  } as Pick<FileService, 'getFileContentById'> as FileService);

const context = { workspaceId: 'workspace-id' } as ToolExecutionContext;

describe('ExtractJsonPathsTool', () => {
  it('explains every unresolved path in the error when none resolves', async () => {
    const output = await buildTool().execute(
      { fileId: 'file-id', paths: ['$.records', '$.result.records[0].city'] },
      context,
    );

    expect(output.success).toBe(false);
    expect(output.error).toBe(
      'Could not resolve any path. ' +
        '$.records: Key "records" not found. Available keys: success, message, result. ' +
        '$.result.records[0].city: Key "city" not found. Available keys: id.',
    );
  });

  it('succeeds without an error when at least one path resolves', async () => {
    const output = await buildTool().execute(
      { fileId: 'file-id', paths: ['$.records', '$.result.records[1].city'] },
      context,
    );

    expect(output.success).toBe(true);
    expect(output.message).toBe('Extracted 1/2 path(s)');
    expect(output.error).toBeUndefined();
  });
});
