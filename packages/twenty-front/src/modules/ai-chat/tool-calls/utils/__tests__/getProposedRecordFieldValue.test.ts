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

  it('shows links as proposed, since the label and secondary links are cleared when left out', () => {
    expect(
      getProposedRecordFieldValue({
        fieldDefinition: { type: FieldMetadataType.LINKS },
        proposedValue: { primaryLinkUrl: 'https://acme.com' },
        currentValue: {
          primaryLinkUrl: 'https://acme.io',
          primaryLinkLabel: 'Acme',
          secondaryLinks: [{ url: 'https://blog.acme.io', label: 'Blog' }],
        },
      }),
    ).toEqual({ primaryLinkUrl: 'https://acme.com' });
  });

  it('shows phones as proposed, since additional phones are cleared when left out', () => {
    expect(
      getProposedRecordFieldValue({
        fieldDefinition: { type: FieldMetadataType.PHONES },
        proposedValue: { primaryPhoneNumber: '612345678' },
        currentValue: {
          primaryPhoneNumber: '698765432',
          additionalPhones: [{ number: '611111111' }],
        },
      }),
    ).toEqual({ primaryPhoneNumber: '612345678' });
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
