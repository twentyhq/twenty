import { mapLogicFunctionFilesInputs } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/map-logic-function-files-inputs.util';

const mapFiles = (files: unknown) => ({ mapped: files });

describe('mapLogicFunctionFilesInputs', () => {
  it('should map only the inputs declared as files', () => {
    const result = mapLogicFunctionFilesInputs({
      input: { message: 'Hello', attachments: [{ id: 'file-id' }] },
      properties: {
        message: { type: 'string' },
        attachments: { type: 'files' },
      },
      mapFiles,
    });

    expect(result).toEqual({
      message: 'Hello',
      attachments: { mapped: [{ id: 'file-id' }] },
    });
  });

  it('should map files inputs nested in objects', () => {
    const result = mapLogicFunctionFilesInputs({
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
      mapFiles,
    });

    expect(result).toEqual({
      options: { attachments: { mapped: [] }, subject: 'Hi' },
    });
  });

  it('should map files inputs nested in array items', () => {
    const result = mapLogicFunctionFilesInputs({
      input: {
        batches: [
          { attachments: [{ id: 'first-file-id' }] },
          { attachments: [{ id: 'second-file-id' }] },
        ],
      },
      properties: {
        batches: {
          type: 'array',
          items: {
            type: 'object',
            properties: { attachments: { type: 'files' } },
          },
        },
      },
      mapFiles,
    });

    expect(result).toEqual({
      batches: [
        { attachments: { mapped: [{ id: 'first-file-id' }] } },
        { attachments: { mapped: [{ id: 'second-file-id' }] } },
      ],
    });
  });

  it('should leave the input untouched without a schema', () => {
    const input = { attachments: [{ id: 'file-id' }] };

    const result = mapLogicFunctionFilesInputs({
      input,
      properties: undefined,
      mapFiles,
    });

    expect(result).toEqual(input);
  });
});
