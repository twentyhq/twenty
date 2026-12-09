import { getWorkflowCodeFieldsFilesValue } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsFilesValue';

const uploadedFile = {
  id: '20202020-6a1b-4c8e-9a54-0d6f2f6c1a11',
  name: 'Contract.pdf',
  size: 1024,
  type: 'application/pdf',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('getWorkflowCodeFieldsFilesValue', () => {
  it('should keep uploaded files and mapped variables', () => {
    expect(
      getWorkflowCodeFieldsFilesValue([
        uploadedFile,
        '{{trigger.record.files}}',
      ]),
    ).toEqual([uploadedFile, '{{trigger.record.files}}']);
  });

  it('should show a bare variable as one mapped variable', () => {
    expect(getWorkflowCodeFieldsFilesValue('{{trigger.record.files}}')).toEqual(
      ['{{trigger.record.files}}'],
    );
  });

  it('should be empty for a value that holds no files', () => {
    expect(getWorkflowCodeFieldsFilesValue(undefined)).toEqual([]);
    expect(getWorkflowCodeFieldsFilesValue('')).toEqual([]);
    expect(getWorkflowCodeFieldsFilesValue('not a variable')).toEqual([]);
  });
});
