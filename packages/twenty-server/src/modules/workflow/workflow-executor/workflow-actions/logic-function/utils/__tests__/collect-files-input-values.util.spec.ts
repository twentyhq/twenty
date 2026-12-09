import { FieldMetadataType } from 'twenty-shared/types';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

import { collectFilesInputValues } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/collect-files-input-values.util';

const properties: Record<string, InputSchemaProperty> = {
  messageText: { type: 'string' },
  attachments: { type: FieldMetadataType.FILES },
  message: {
    type: 'object',
    properties: {
      subject: { type: 'string' },
      attachments: { type: FieldMetadataType.FILES },
    },
  },
  messages: {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        text: { type: 'string' },
        attachments: { type: FieldMetadataType.FILES },
      },
    },
  },
};

describe('collectFilesInputValues', () => {
  it('should collect the values of files inputs at any depth', () => {
    expect(
      collectFilesInputValues({
        properties,
        input: {
          messageText: 'Hello',
          attachments: [{ id: 'top-level-file' }],
          message: { subject: 'Hi', attachments: [{ id: 'nested-file' }] },
        },
      }),
    ).toEqual([[{ id: 'top-level-file' }], [{ id: 'nested-file' }]]);
  });

  it('should collect the values of files inputs inside array items', () => {
    expect(
      collectFilesInputValues({
        properties,
        input: {
          messages: [
            { text: 'First', attachments: [{ id: 'first-file' }] },
            { text: 'Second', attachments: [{ id: 'second-file' }] },
          ],
        },
      }),
    ).toEqual([[{ id: 'first-file' }], [{ id: 'second-file' }]]);
  });

  it('should ignore inputs the schema does not declare as files', () => {
    expect(
      collectFilesInputValues({
        properties,
        input: {
          messageText: [{ id: 'not-a-files-input' }],
          undeclared: { attachments: [{ id: 'undeclared-file' }] },
          message: 'not an object',
        },
      }),
    ).toEqual([]);
  });
});
