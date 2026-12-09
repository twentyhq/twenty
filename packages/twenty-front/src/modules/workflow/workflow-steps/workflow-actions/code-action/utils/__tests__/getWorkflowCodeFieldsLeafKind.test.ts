import { FieldMetadataType } from 'twenty-shared/types';

import { getWorkflowCodeFieldsLeafKind } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsLeafKind';

describe('getWorkflowCodeFieldsLeafKind', () => {
  it('uses a dynamic select for a string with an option source', () => {
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'string',
        optionsSource: {
          type: 'myConnectedAccounts',
          connectionProviderName: 'linkedin',
        },
      }),
    ).toBe('dynamic-select');
  });
  it('should map schema types to leaf editor kind', () => {
    expect(getWorkflowCodeFieldsLeafKind({ type: 'boolean' })).toBe('boolean');
    expect(
      getWorkflowCodeFieldsLeafKind({ type: FieldMetadataType.BOOLEAN }),
    ).toBe('boolean');
    expect(getWorkflowCodeFieldsLeafKind({ type: 'number' })).toBe('number');
    expect(
      getWorkflowCodeFieldsLeafKind({ type: FieldMetadataType.NUMBER }),
    ).toBe('number');
    expect(
      getWorkflowCodeFieldsLeafKind({ type: FieldMetadataType.NUMERIC }),
    ).toBe('number');
    expect(getWorkflowCodeFieldsLeafKind({ type: 'string' })).toBe('text');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'string',
        enum: ['plain', 'markdown'],
      }),
    ).toBe('enum');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: FieldMetadataType.TEXT,
        enum: ['a', 'b'],
      }),
    ).toBe('enum');
    expect(getWorkflowCodeFieldsLeafKind({ type: 'string', enum: [] })).toBe(
      'text',
    );
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'string',
        optionsLogicFunctionUniversalIdentifier: 'list-channels',
      }),
    ).toBe('enum');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: {
          type: 'string',
          optionsLogicFunctionUniversalIdentifier: 'list-channels',
        },
      }),
    ).toBe('enum-array');
    expect(getWorkflowCodeFieldsLeafKind(undefined)).toBe('text');
  });

  it('should map record/records types to record kinds', () => {
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'record',
        objectUniversalIdentifier: 'company-universal-identifier',
      }),
    ).toBe('record');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'records',
        objectUniversalIdentifier: 'person-universal-identifier',
      }),
    ).toBe('record-array');
  });

  it('should map arrays of primitives to the array kind', () => {
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: { type: 'string' },
      }),
    ).toBe('array');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: { type: 'number' },
      }),
    ).toBe('array');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: { type: 'boolean' },
      }),
    ).toBe('array');
    expect(
      getWorkflowCodeFieldsLeafKind({ type: FieldMetadataType.ARRAY }),
    ).toBe('array');
  });

  it('should map arrays of string enums to the enum-array kind', () => {
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: { type: 'string', enum: ['email', 'sms'] },
      }),
    ).toBe('enum-array');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: FieldMetadataType.ARRAY,
        items: { type: FieldMetadataType.TEXT, enum: ['email'] },
      }),
    ).toBe('enum-array');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: { type: 'string', enum: [] },
      }),
    ).toBe('array');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: { type: 'number', enum: ['1', '2'] },
      }),
    ).toBe('array');
  });

  it('should map the legacy object/array+marker form to record kinds', () => {
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'object',
        objectUniversalIdentifier: 'company-universal-identifier',
      }),
    ).toBe('record');
    expect(
      getWorkflowCodeFieldsLeafKind({
        type: 'array',
        items: {
          type: 'object',
          objectUniversalIdentifier: 'person-universal-identifier',
        },
      }),
    ).toBe('record-array');
    expect(getWorkflowCodeFieldsLeafKind({ type: 'object' })).toBe('text');
  });
});
