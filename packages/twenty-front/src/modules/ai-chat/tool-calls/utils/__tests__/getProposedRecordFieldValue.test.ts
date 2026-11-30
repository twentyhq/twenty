import { getProposedRecordFieldValue } from '@/ai-chat/tool-calls/utils/getProposedRecordFieldValue';
import { FieldMetadataType } from '~/generated-metadata/graphql';

describe('getProposedRecordFieldValue', () => {
  it('keeps the current sub-fields a composite update leaves out', () => {
    expect(
      getProposedRecordFieldValue({
        fieldDefinition: { type: FieldMetadataType.FULL_NAME },
        proposedValue: { firstName: 'Grace' },
        currentValue: { firstName: 'Ada', lastName: 'Lovelace' },
      }),
    ).toEqual({ firstName: 'Grace', lastName: 'Lovelace' });
  });

  it('shows rich text as proposed, since its markdown replaces the whole document', () => {
    expect(
      getProposedRecordFieldValue({
        fieldDefinition: { type: FieldMetadataType.RICH_TEXT },
        proposedValue: { markdown: 'Call Acme Friday' },
        currentValue: {
          markdown: 'Call Acme Monday',
          tiptap: '{"type":"doc"}',
          blocknote: null,
        },
      }),
    ).toEqual({ markdown: 'Call Acme Friday' });
  });

  it('shows a JSON object as proposed, since it replaces the stored one', () => {
    expect(
      getProposedRecordFieldValue({
        fieldDefinition: { type: FieldMetadataType.RAW_JSON },
        proposedValue: { a: 3 },
        currentValue: { a: 1, b: 2 },
      }),
    ).toEqual({ a: 3 });
  });

  it('shows the proposed value when the current record is not loaded', () => {
    expect(
      getProposedRecordFieldValue({
        fieldDefinition: { type: FieldMetadataType.FULL_NAME },
        proposedValue: { firstName: 'Grace' },
        currentValue: undefined,
      }),
    ).toEqual({ firstName: 'Grace' });
  });

  it('shows the proposed value of a field it does not know', () => {
    expect(
      getProposedRecordFieldValue({
        proposedValue: { firstName: 'Grace' },
        currentValue: { firstName: 'Ada', lastName: 'Lovelace' },
      }),
    ).toEqual({ firstName: 'Grace' });
  });
});
