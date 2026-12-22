import { type FieldMetadataTypesToTestForCreateInputValidation } from 'test/integration/graphql/suites/inputs-validation/types/field-metadata-type-to-test.type';
import {
  joinColumnNameForManyToOneMorphRelationField1,
  TEST_TARGET_OBJECT_RECORD_ID_FIELD_VALUE,
} from 'test/integration/graphql/suites/inputs-validation/utils/setup-test-objects-with-all-field-types.util';
import { FieldMetadataType } from 'twenty-shared/types';

export const successfulCreateInputByFieldMetadataType: {
  [
    K in Exclude<
      FieldMetadataTypesToTestForCreateInputValidation,
      FieldMetadataType.FILES // Done in files-field-sync.integration-spec.ts
    >
  ]: {
    input: any;
    validateInput: (record: Record<string, any>) => boolean;
  }[];
} = {
  [FieldMetadataType.TEXT]: [
    {
      input: {
        textField: 'test',
      },
      validateInput: (record: Record<string, any>) => {
        return record.textField === 'test';
      },
    },
  ],
  [FieldMetadataType.NUMBER]: [
    {
      input: {
        numberField: 1,
      },
      validateInput: (record: Record<string, any>) => {
        return record.numberField === 1;
      },
    },
  ],
  [FieldMetadataType.UUID]: [
    {
      input: {
        uuidField: '00000000-0000-4000-8000-000000000000',
      },
      validateInput: (record: Record<string, any>) => {
        return record.uuidField === '00000000-0000-4000-8000-000000000000';
      },
    },
  ],
  [FieldMetadataType.SELECT]: [
    {
      input: {
        selectField: 'OPTION_1',
      },
      validateInput: (record: Record<string, any>) => {
        return record.selectField === 'OPTION_1';
      },
    },
    {
      input: {
        selectField: null,
      },
      validateInput: (record: Record<string, any>) => {
        return record.selectField === null;
      },
    },
  ],
  [FieldMetadataType.RELATION]: [
    {
      input: {
        manyToOneRelationFieldId: TEST_TARGET_OBJECT_RECORD_ID_FIELD_VALUE,
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.manyToOneRelationFieldId ===
          TEST_TARGET_OBJECT_RECORD_ID_FIELD_VALUE
        );
      },
    },
    {
      input: {
        manyToOneRelationFieldId: null,
      },
      validateInput: (record: Record<string, any>) => {
        return record.manyToOneRelationFieldId === null;
      },
    },
  ],
  [FieldMetadataType.MORPH_RELATION]: [
    {
      input: {
        [joinColumnNameForManyToOneMorphRelationField1]:
          TEST_TARGET_OBJECT_RECORD_ID_FIELD_VALUE,
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record[joinColumnNameForManyToOneMorphRelationField1] ===
          TEST_TARGET_OBJECT_RECORD_ID_FIELD_VALUE
        );
      },
    },
    {
      input: {
        [joinColumnNameForManyToOneMorphRelationField1]: null,
      },
      validateInput: (record: Record<string, any>) => {
        return record[joinColumnNameForManyToOneMorphRelationField1] === null;
      },
    },
  ],
  [FieldMetadataType.RAW_JSON]: [
    {
      input: {
        rawJsonField: { key: 'value' },
      },
      validateInput: (record: Record<string, any>) => {
        return record.rawJsonField.key === 'value';
      },
    },
    {
      input: {
        rawJsonField: {},
      },
      validateInput: (record: Record<string, any>) => {
        return record.rawJsonField === null;
      },
    },
  ],
  [FieldMetadataType.ARRAY]: [
    {
      input: {
        arrayField: ['item1', 'item2'],
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.arrayField.length === 2 &&
          record.arrayField.includes('item1') &&
          record.arrayField.includes('item2')
        );
      },
    },
    {
      input: {
        arrayField: 'item1',
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.arrayField.length === 1 && record.arrayField.includes('item1')
        );
      },
    },
  ],
  [FieldMetadataType.RATING]: [
    {
      input: {
        ratingField: 'RATING_2',
      },
      validateInput: (record: Record<string, any>) => {
        return record.ratingField === 'RATING_2';
      },
    },
  ],
  [FieldMetadataType.MULTI_SELECT]: [
    {
      input: {
        multiSelectField: ['OPTION_1'],
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.multiSelectField.includes('OPTION_1') &&
          record.multiSelectField.length === 1
        );
      },
    },
    {
      input: {
        multiSelectField: [],
      },
      validateInput: (record: Record<string, any>) => {
        return (
          Array.isArray(record.multiSelectField) &&
          record.multiSelectField.length === 0
        );
      },
    },
    {
      input: {
        multiSelectField: null,
      },
      validateInput: (record: Record<string, any>) => {
        return (
          Array.isArray(record.multiSelectField) &&
          record.multiSelectField.length === 0
        );
      },
    },
  ],
  [FieldMetadataType.DATE]: [
    {
      input: {
        dateField: null,
      },
      validateInput: (record: Record<string, any>) => {
        return record.dateField === null;
      },
    },
    {
      input: {
        dateField: '2025-01-13',
      },
      validateInput: (record: Record<string, any>) => {
        return new Date(record.dateField).toDateString() === 'Mon Jan 13 2025';
      },
    },
  ],
  [FieldMetadataType.DATE_TIME]: [
    {
      input: {
        dateTimeField: '2025-01-13T10:30:00.000Z',
      },
      validateInput: (record: Record<string, any>) => {
        const date = new Date(record.dateTimeField);

        return (
          date.toDateString() === 'Mon Jan 13 2025' &&
          date.getUTCHours() === 10 &&
          date.getUTCMinutes() === 30 &&
          date.getUTCSeconds() === 0 &&
          date.getUTCMilliseconds() === 0
        );
      },
    },
    {
      input: {
        dateTimeField: '2026-05-07',
      },
      validateInput: (record: Record<string, any>) => {
        const date = new Date(record.dateTimeField);

        return date.toISOString() === '2026-05-07T00:00:00.000Z';
      },
    },
  ],
  [FieldMetadataType.BOOLEAN]: [
    {
      input: {
        booleanField: null,
      },
      validateInput: (record: Record<string, any>) => {
        return record.booleanField === null;
      },
    },
    {
      input: {
        booleanField: false,
      },
      validateInput: (record: Record<string, any>) => {
        return record.booleanField === false;
      },
    },
    {
      input: {
        booleanField: true,
      },
      validateInput: (record: Record<string, any>) => {
        return record.booleanField === true;
      },
    },
  ],
  [FieldMetadataType.ADDRESS]: [
    {
      input: {
        addressField: {
          addressPostcode: 'address postcode',
          addressStreet1: 'address street 1',
          addressStreet2: 'address street 2',
          addressCity: 'address city',
          addressState: 'address state',
          addressCountry: 'address country',
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.addressField.addressPostcode === 'address postcode' &&
          record.addressField.addressStreet1 === 'address street 1' &&
          record.addressField.addressStreet2 === 'address street 2' &&
          record.addressField.addressCity === 'address city' &&
          record.addressField.addressState === 'address state' &&
          record.addressField.addressCountry === 'address country'
        );
      },
    },
  ],
  [FieldMetadataType.CURRENCY]: [
    {
      input: {
        currencyField: { amountMicros: 1000000, currencyCode: 'USD' },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          Number(record.currencyField.amountMicros) === 1000000 &&
          record.currencyField.currencyCode === 'USD'
        );
      },
    },
  ],
  [FieldMetadataType.EMAILS]: [
    {
      input: {
        emailsField: {
          primaryEmail: 'test@test.com',
          additionalEmails: ['test2@test.com'],
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.emailsField.primaryEmail === 'test@test.com' &&
          record.emailsField.additionalEmails.length === 1 &&
          record.emailsField.additionalEmails[0] === 'test2@test.com'
        );
      },
    },
  ],
  [FieldMetadataType.PHONES]: [
    {
      input: {
        phonesField: {
          primaryPhoneNumber: '123456789',
          primaryPhoneCountryCode: 'FR',
          primaryPhoneCallingCode: '+33',
          additionalPhones: [
            { number: '123456789', callingCode: '+33', countryCode: 'FR' },
          ],
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.phonesField.primaryPhoneNumber === '123456789' &&
          record.phonesField.primaryPhoneCountryCode === 'FR' &&
          record.phonesField.primaryPhoneCallingCode === '+33' &&
          record.phonesField.additionalPhones.length === 1 &&
          record.phonesField.additionalPhones[0].number === '123456789' &&
          record.phonesField.additionalPhones[0].callingCode === '+33' &&
          record.phonesField.additionalPhones[0].countryCode === 'FR'
        );
      },
    },
    {
      input: {
        phonesField: {
          primaryPhoneNumber: '123456789',
          primaryPhoneCountryCode: 'FR',
          primaryPhoneCallingCode: '+33',
          additionalPhones: [
            { number: '', callingCode: '+33', countryCode: 'FR' },
            { number: '123456789', callingCode: '+33', countryCode: 'FR' },
          ],
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.phonesField.additionalPhones.length === 1 &&
          record.phonesField.additionalPhones[0].number === '123456789'
        );
      },
    },
  ],
  [FieldMetadataType.FULL_NAME]: [
    {
      input: {
        fullNameField: {
          firstName: 'John',
          lastName: 'Doe',
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.fullNameField.firstName === 'John' &&
          record.fullNameField.lastName === 'Doe'
        );
      },
    },
  ],
  [FieldMetadataType.ICON]: [
    {
      input: {
        iconField: {
          name: 'IconBug',
          color: 'blue',
          backgroundColor: 'gray',
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.iconField.name === 'IconBug' &&
          record.iconField.color === 'blue' &&
          record.iconField.backgroundColor === 'gray'
        );
      },
    },
    {
      input: {
        iconField: {
          name: '',
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.iconField.name === null &&
          record.iconField.color === null &&
          record.iconField.backgroundColor === null
        );
      },
    },
  ],
  [FieldMetadataType.LINKS]: [
    {
      input: {
        linksField: {
          primaryLinkUrl: 'https://twenty.com',
          primaryLinkLabel: '#1 Open source CRM',
          secondaryLinks: [{ url: 'twenty.com', label: '#1 Open source CRM' }],
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.linksField.primaryLinkUrl === 'https://twenty.com' &&
          record.linksField.primaryLinkLabel === '#1 Open source CRM' &&
          record.linksField.secondaryLinks.length === 1 &&
          record.linksField.secondaryLinks[0].url === 'twenty.com' &&
          record.linksField.secondaryLinks[0].label === '#1 Open source CRM'
        );
      },
    },
  ],
  [FieldMetadataType.RICH_TEXT]: [
    {
      input: {
        richTextField: {
          blocknote:
            '[{"type":"paragraph","content":[{"type":"text","text":"test"}]}]',
          markdown: 'test',
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.richTextField.blocknote ===
            '[{"type":"paragraph","content":[{"type":"text","text":"test"}]}]' &&
          record.richTextField.markdown === 'test' &&
          JSON.parse(record.richTextField.tiptap).content[0].content[0].text ===
            'test'
        );
      },
    },
    {
      input: {
        richTextField: {
          blocknote: null,
          markdown: null,
          tiptap:
            '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"test","marks":[{"type":"bold"}]}]}]}',
        },
      },
      validateInput: (record: Record<string, any>) => {
        return (
          record.richTextField.blocknote === null &&
          record.richTextField.markdown === '**test**' &&
          JSON.parse(record.richTextField.tiptap).attrs.schemaVersion === 1
        );
      },
    },
  ],
  [FieldMetadataType.POSITION]: [
    {
      input: {
        position: 1000,
      },
      validateInput: (record: Record<string, any>) => {
        return record.position === 1000;
      },
    },
    {
      input: {
        position: 'last',
      },
      validateInput: (record: Record<string, any>) => {
        return record.position > 1000;
      },
    },
    {
      input: {
        position: 'first',
      },
      validateInput: (record: Record<string, any>) => {
        return record.position < 1000;
      },
    },
    {
      input: {
        name: 'position',
        position: undefined,
      },
      validateInput: (record: Record<string, any>) => {
        return typeof record.position === 'number';
      },
    },
  ],
};
