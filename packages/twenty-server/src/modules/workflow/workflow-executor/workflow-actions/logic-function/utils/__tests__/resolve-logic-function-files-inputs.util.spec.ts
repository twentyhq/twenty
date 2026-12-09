import { resolveLogicFunctionFilesInputs } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/resolve-logic-function-files-inputs.util';

const resolveFiles = async (files: unknown) => ({ resolved: files });

describe('resolveLogicFunctionFilesInputs', () => {
  it('should resolve only the inputs declared as files', async () => {
    const result = await resolveLogicFunctionFilesInputs({
      input: { message: 'Hello', attachments: [{ id: 'file-id' }] },
      properties: {
        message: { type: 'string' },
        attachments: { type: 'files' },
      },
      resolveFiles,
    });

    expect(result).toEqual({
      message: 'Hello',
      attachments: { resolved: [{ id: 'file-id' }] },
    });
  });

  it('should resolve files inputs nested in objects', async () => {
    const result = await resolveLogicFunctionFilesInputs({
      input: { options: { attachments: [], subject: 'Hi' } },
      properties: {
        options: {
          type: 'object',
          properties: {
            attachments: { type: 'files' },
            subject: { type: 'string' },
          },
        },
      },
      resolveFiles,
    });

    expect(result).toEqual({
      options: { attachments: { resolved: [] }, subject: 'Hi' },
    });
  });

  it('should leave the input untouched without a schema', async () => {
    const input = { attachments: [{ id: 'file-id' }] };

    const result = await resolveLogicFunctionFilesInputs({
      input,
      properties: undefined,
      resolveFiles,
    });

    expect(result).toEqual(input);
  });
});
