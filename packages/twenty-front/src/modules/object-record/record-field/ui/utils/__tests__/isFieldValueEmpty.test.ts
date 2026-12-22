import {
  booleanFieldDefinition,
  fieldMetadataId,
  fullNameFieldDefinition,
  linksFieldDefinition,
  morphRelationFieldDefinition,
  relationFieldDefinition,
  richTextFieldDefinition,
  selectFieldDefinition,
} from '@/object-record/record-field/ui/__mocks__/fieldDefinitions';
import { type FieldDefinition } from '@/object-record/record-field/ui/types/FieldDefinition';
import { type FieldCurrencyMetadata } from '@/object-record/record-field/ui/types/FieldMetadata';
import { FieldMetadataType } from '~/generated-metadata/graphql';

import { isFieldValueEmpty } from '@/object-record/record-field/ui/utils/isFieldValueEmpty';

describe('isFieldValueEmpty', () => {
  it('should return correct value for boolean field', () => {
    expect(
      isFieldValueEmpty({
        fieldDefinition: booleanFieldDefinition,
        fieldValue: null,
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: booleanFieldDefinition,
        fieldValue: false,
      }),
    ).toBe(false);
    expect(
      isFieldValueEmpty({
        fieldDefinition: booleanFieldDefinition,
        fieldValue: true,
      }),
    ).toBe(false);
  });

  it('should return correct value for relation field', () => {
    expect(
      isFieldValueEmpty({
        fieldDefinition: relationFieldDefinition,
        fieldValue: null,
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: relationFieldDefinition,
        fieldValue: { foo: 'bar' },
      }),
    ).toBe(false);
    expect(
      isFieldValueEmpty({
        fieldDefinition: relationFieldDefinition,
        fieldValue: [],
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: relationFieldDefinition,
        fieldValue: [{ id: '123' }],
      }),
    ).toBe(false);
  });

  it('should return correct value for select field', () => {
    // If the value does not match the fieldDefinition, it will always return `false`
    // Should it return `false` or `true` if the fieldValue doesn't match?
    expect(
      isFieldValueEmpty({
        fieldDefinition: selectFieldDefinition,
        fieldValue: '',
      }),
    ).toBe(false);
  });

  it('should return correct value for currency field', () => {
    const fieldDefinition: FieldDefinition<FieldCurrencyMetadata> = {
      fieldMetadataId,
      label: 'Annual Income',
      iconName: 'cashCow',
      type: FieldMetadataType.CURRENCY,
      metadata: {
        fieldName: 'annualIncome',
        placeHolder: '100000',
        isPositive: true,
      },
    };

    expect(
      isFieldValueEmpty({
        fieldDefinition,
        fieldValue: { currencyCode: 'USD', amountMicros: 1000000 },
      }),
    ).toBe(false);
    expect(
      isFieldValueEmpty({
        fieldDefinition,
        fieldValue: { currencyCode: 'USD' },
      }),
    ).toBe(true);
  });

  it('should return correct value for fullname field', () => {
    expect(
      isFieldValueEmpty({
        fieldDefinition: fullNameFieldDefinition,
        fieldValue: { firstName: '', lastName: '' },
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: fullNameFieldDefinition,
        fieldValue: { firstName: 'Sheldon', lastName: '' },
      }),
    ).toBe(false);
  });

  it('should return correct value for icon field', () => {
    expect(
      isFieldValueEmpty({
        fieldDefinition: { type: FieldMetadataType.ICON },
        fieldValue: { name: null, color: 'blue', backgroundColor: null },
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: { type: FieldMetadataType.ICON },
        fieldValue: { name: 'IconRocket', color: null, backgroundColor: null },
      }),
    ).toBe(false);
  });

  it('should return correct value for avatar field', () => {
    const emptyAvatar = {
      iconName: null,
      iconColor: 'blue',
      emoji: null,
      backgroundColor: 'turquoise',
      files: [],
    };

    expect(
      isFieldValueEmpty({
        fieldDefinition: { type: FieldMetadataType.AVATAR },
        fieldValue: emptyAvatar,
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: { type: FieldMetadataType.AVATAR },
        fieldValue: { ...emptyAvatar, emoji: '🚀' },
      }),
    ).toBe(false);
    expect(
      isFieldValueEmpty({
        fieldDefinition: { type: FieldMetadataType.AVATAR },
        fieldValue: {
          ...emptyAvatar,
          files: [{ fileId: 'file-id', label: 'picture.png' }],
        },
      }),
    ).toBe(false);
  });

  it('should return correct value for links field', () => {
    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: {
          primaryLinkUrl: null,
          primaryLinkLabel: null,
          secondaryLinks: [],
        },
      }),
    ).toBe(true);

    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: null,
      }),
    ).toBe(true);

    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: {
          primaryLinkUrl: 'https://www.twenty.com',
          primaryLinkLabel: 'Twenty Website',
          secondaryLinks: [],
        },
      }),
    ).toBe(false);

    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: {
          primaryLinkUrl: null,
          primaryLinkLabel: null,
          secondaryLinks: [
            { url: 'https://docs.twenty.com', label: 'Documentation' },
          ],
        },
      }),
    ).toBe(false);

    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: {
          primaryLinkUrl: 'lydia,com',
          primaryLinkLabel: 'Invalid URL',
          secondaryLinks: [
            { url: 'https://docs.twenty.com', label: 'Documentation' },
          ],
        },
      }),
    ).toBe(false);

    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: {
          primaryLinkUrl: 'https://www.twenty.com',
          primaryLinkLabel: 'Twenty Website',
          secondaryLinks: [{ url: 'wikipedia', label: 'Invalid URL' }],
        },
      }),
    ).toBe(false);

    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: {
          primaryLinkUrl: 'lydia,com',
          primaryLinkLabel: 'Invalid URL',
          secondaryLinks: [{ url: 'wikipedia', label: 'Invalid URL' }],
        },
      }),
    ).toBe(true);

    expect(
      isFieldValueEmpty({
        fieldDefinition: linksFieldDefinition,
        fieldValue: {
          primaryLinkUrl: null,
          primaryLinkLabel: null,
          secondaryLinks: [
            { url: 'wikipedia', label: 'Invalid URL' },
            { url: 'https://docs.twenty.com', label: 'Documentation' },
          ],
        },
      }),
    ).toBe(false);
  });

  it('should return correct value for rich text field', () => {
    expect(
      isFieldValueEmpty({
        fieldDefinition: richTextFieldDefinition,
        fieldValue: null,
      }),
    ).toBe(true);

    expect(
      isFieldValueEmpty({
        fieldDefinition: richTextFieldDefinition,
        fieldValue: { tiptap: null, markdown: null },
      }),
    ).toBe(true);

    expect(
      isFieldValueEmpty({
        fieldDefinition: richTextFieldDefinition,
        fieldValue: { tiptap: '', markdown: null },
      }),
    ).toBe(true);

    expect(
      isFieldValueEmpty({
        fieldDefinition: richTextFieldDefinition,
        fieldValue: {
          tiptap: '{"type":"doc","content":[{"type":"paragraph"}]}',
          markdown: null,
        },
      }),
    ).toBe(false);

    expect(
      isFieldValueEmpty({
        fieldDefinition: richTextFieldDefinition,
        fieldValue: { blocknote: '[{"type":"paragraph"}]', markdown: null },
      }),
    ).toBe(false);

    expect(
      isFieldValueEmpty({
        fieldDefinition: richTextFieldDefinition,
        fieldValue: { tiptap: null, markdown: 'some text' },
      }),
    ).toBe(false);
  });

  it('should return correct value for morph relation field', () => {
    expect(
      isFieldValueEmpty({
        fieldDefinition: morphRelationFieldDefinition,
        fieldValue: null,
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: morphRelationFieldDefinition,
        fieldValue: [{ value: null }, { value: [] }],
      }),
    ).toBe(true);
    expect(
      isFieldValueEmpty({
        fieldDefinition: morphRelationFieldDefinition,
        fieldValue: [{ value: [{ id: '123' }] }],
      }),
    ).toBe(false);
  });
});
