import { type ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type FileStorageService } from 'src/engine/core-modules/file-storage/services/file-storage.service';
import { ToolOutputSpillService } from 'src/engine/core-modules/tool/services/tool-output-spill.service';
import { MAX_INLINE_TOOL_OUTPUT_BYTES } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/max-inline-tool-output-bytes.constant';
import { type ToolOutput } from 'src/engine/core-modules/tool/types/tool-output.type';

jest.mock('src/engine/core-modules/application/application.service', () => ({
  ApplicationService: class {},
}));
jest.mock(
  'src/engine/core-modules/file-storage/services/file-storage.service',
  () => ({
    FileStorageService: class {},
  }),
);

const context = { workspaceId: 'workspace-id' };
const update = { toolName: 'update_one_company', isReadOnly: false };
const byteLength = (output: ToolOutput) =>
  Buffer.byteLength(JSON.stringify(output));

const sizedOutput = (size: number) => {
  const output = {
    success: true,
    message: 'Update applied.',
    result: { text: '' },
  };

  output.result.text = 'x'.repeat(size - byteLength(output));

  return output;
};

const setup = () => {
  const writeFile = jest.fn().mockResolvedValue({ id: 'saved-file' });
  const service = new ToolOutputSpillService(
    { writeFile } as unknown as FileStorageService,
    {
      findWorkspaceTwentyStandardAndCustomApplicationOrThrow: jest
        .fn()
        .mockResolvedValue({
          workspaceCustomFlatApplication: {
            universalIdentifier: 'application',
          },
        }),
    } as unknown as ApplicationService,
  );

  return { service, writeFile };
};

describe('ToolOutputSpillService', () => {
  it.each([MAX_INLINE_TOOL_OUTPUT_BYTES - 1, MAX_INLINE_TOOL_OUTPUT_BYTES])(
    'leaves a %i-byte result inline',
    async (size) => {
      const { service, writeFile } = setup();
      const output = sizedOutput(size);

      expect(await service.spillIfTooLarge(output, context, update)).toBe(
        output,
      );
      expect(writeFile).not.toHaveBeenCalled();
    },
  );

  it('saves the complete output and returns its reference just above the limit', async () => {
    const { service, writeFile } = setup();
    const output = sizedOutput(MAX_INLINE_TOOL_OUTPUT_BYTES + 1);
    const saved = await service.spillIfTooLarge(output, context, update);

    expect(writeFile).toHaveBeenCalledWith(
      expect.objectContaining({
        sourceFile: Buffer.from(JSON.stringify(output)),
        workspaceId: context.workspaceId,
      }),
    );
    expect(saved).toMatchObject({
      message: output.message,
      result: { spilled: true, outputRef: { fileId: 'saved-file' } },
    });
    expect(byteLength(saved)).toBeLessThanOrEqual(MAX_INLINE_TOOL_OUTPUT_BYTES);
  });

  it.each([true, false])(
    'retains the outcome, warnings and attachment when storage succeeds: %s',
    async (stored) => {
      const { service, writeFile } = setup();

      if (!stored) {
        writeFile.mockRejectedValue(new Error('Storage unavailable'));
      }

      const outcome = {
        success: false,
        message: 'One change applied. Do not repeat it.',
        error: 'Second change rejected.',
        modelInputFile: {
          url: 'https://example.com/sample',
          filename: 'sample',
          mediaType: 'text/plain',
        },
      };
      const saved = await service.spillIfTooLarge(
        {
          ...outcome,
          warnings: ['Read back before continuing.'],
          result: { details: '"\\😀'.repeat(5000) },
        },
        context,
        update,
      );

      expect(saved).toMatchObject(outcome);
      expect(saved.warnings).toContain('Read back before continuing.');
      expect(byteLength(saved)).toBeLessThanOrEqual(
        MAX_INLINE_TOOL_OUTPUT_BYTES,
      );

      if (!stored) {
        expect(saved.result).not.toHaveProperty('outputRef');
        expect(saved.warnings?.join(' ')).toContain('Do not repeat a write');
      }
    },
  );

  it('suggests a narrower read only for a read-only tool', async () => {
    const { service, writeFile } = setup();

    writeFile.mockRejectedValue(new Error('No space'));

    const result = await service.spillIfTooLarge(
      {
        success: true,
        message: '37 matches.',
        result: { rows: 'x'.repeat(17000) },
      },
      context,
      { toolName: 'find_many_companies', isReadOnly: true },
    );

    expect(result.warnings?.join(' ')).toContain('narrow the read');
    expect(result.result).toMatchObject({ truncated: true });
  });

  it('bounds verbose outcomes and avoids recursively spilling a navigation result', async () => {
    const { service, writeFile } = setup();
    const output = await service.spillIfTooLarge(
      {
        success: true,
        message: `2 paths resolved. ${'x'.repeat(20000)} Inspect the missing path.`,
        warnings: Array(1000).fill('Incomplete result.'),
      },
      context,
      { toolName: 'extract_json_paths', isReadOnly: true },
    );

    expect(writeFile).not.toHaveBeenCalled();
    expect(output.message).toContain('2 paths resolved.');
    expect(output.message).toContain('Inspect the missing path.');
    expect(output.result).toMatchObject({
      truncated: true,
      content: expect.stringContaining('array slices'),
    });
    expect(JSON.stringify(output.result)).not.toContain('offset');
    expect(byteLength(output)).toBeLessThanOrEqual(
      MAX_INLINE_TOOL_OUTPUT_BYTES,
    );
  });

  it.each([true, false])(
    'bounds escaped metadata when storage succeeds: %s',
    async (stored) => {
      const { service, writeFile } = setup();

      if (!stored) {
        writeFile.mockRejectedValue(new Error('Storage unavailable'));
      }

      const verbose = '\u0001'.repeat(1024);
      const output = await service.spillIfTooLarge(
        {
          success: false,
          message: `Stopped. ${verbose}`,
          error: `Rejected. ${verbose}`,
          warnings: [`Incomplete. ${verbose}`],
          modelInputFile: {
            url: 'https://example.com/attachment',
            filename: 'x'.repeat(17000),
            mediaType: 'text/plain',
          },
        },
        context,
        update,
      );

      expect(output.message).toContain('Stopped.');
      expect(output.error).toContain('Rejected.');
      expect(output.warnings?.[0]).toContain('Incomplete.');
      expect(output.modelInputFile?.url).toBe('https://example.com/attachment');
      expect(byteLength(output)).toBeLessThanOrEqual(
        MAX_INLINE_TOOL_OUTPUT_BYTES,
      );
    },
  );
});
