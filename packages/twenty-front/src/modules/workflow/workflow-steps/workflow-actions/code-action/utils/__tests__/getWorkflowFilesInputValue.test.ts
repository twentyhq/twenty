import { getWorkflowFilesInputValue } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowFilesInputValue';

describe('getWorkflowFilesInputValue', () => {
  it('should keep an array of files as is', () => {
    const files = ['{{trigger.attachments}}'];

    expect(getWorkflowFilesInputValue(files)).toBe(files);
  });

  it('should wrap a standalone variable in an array', () => {
    expect(getWorkflowFilesInputValue('{{trigger.attachments}}')).toEqual([
      '{{trigger.attachments}}',
    ]);
  });

  it('should fall back to an empty list for any other value', () => {
    expect(getWorkflowFilesInputValue(null)).toEqual([]);
    expect(getWorkflowFilesInputValue('plain text')).toEqual([]);
  });
});
