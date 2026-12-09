import { FieldMetadataType } from 'twenty-shared/types';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

import { mapFilesInputs } from 'src/modules/workflow/workflow-executor/workflow-actions/logic-function/utils/map-files-inputs.util';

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

describe('mapFilesInputs', () => {
  it('should map files inputs at any depth and leave the other inputs as they are', () => {
    expect(
      mapFilesInputs({
        properties,
        input: {
          messageText: 'Hello',
          attachments: 'top-level',
          message: { subject: 'Hi', attachments: 'nested' },
          undeclared: { attachments: 'undeclared' },
        },
        mapFilesInput: (value) => `mapped ${value}`,
      }),
    ).toEqual({
      messageText: 'Hello',
      attachments: 'mapped top-level',
      message: { subject: 'Hi', attachments: 'mapped nested' },
      undeclared: { attachments: 'undeclared' },
    });
  });

  it('should map files inputs inside array items', () => {
    expect(
      mapFilesInputs({
        properties,
        input: {
          messages: [
            { text: 'First', attachments: 'first' },
            { text: 'Second', attachments: 'second' },
          ],
        },
        mapFilesInput: (value) => `mapped ${value}`,
      }),
    ).toEqual({
      messages: [
        { text: 'First', attachments: 'mapped first' },
        { text: 'Second', attachments: 'mapped second' },
      ],
    });
  });

  it('should leave out files inputs the step does not set', () => {
    expect(
      mapFilesInputs({
        properties,
        input: { messageText: 'Hello' },
        mapFilesInput: () => [],
      }),
    ).toEqual({ messageText: 'Hello' });
  });
});
