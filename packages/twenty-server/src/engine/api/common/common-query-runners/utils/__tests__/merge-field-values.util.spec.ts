import { FieldMetadataType } from 'twenty-shared/types';

import { mergeFieldValues } from 'src/engine/api/common/common-query-runners/utils/merge-field-values.util';

describe('mergeFieldValues', () => {
  const PRIORITY_RECORD_ID = 'priority-record-id';
  const RECORDS_WITH_VALUES = [
    { value: 'value1', recordId: 'record1' },
    { value: 'value2', recordId: PRIORITY_RECORD_ID },
    { value: 'value3', recordId: 'record3' },
  ];

  describe('default field types', () => {
    it('should return priority field value for text fields', () => {
      const result = mergeFieldValues(
        FieldMetadataType.TEXT,
        RECORDS_WITH_VALUES,
        PRIORITY_RECORD_ID,
      );

      expect(result).toBe('value2');
    });

    it('should fall back to first record with value when priority record is not found', () => {
      const recordsWithValues = [
        { value: 'value1', recordId: 'record1' },
        { value: 'value3', recordId: 'record3' },
      ];

      const result = mergeFieldValues(
        FieldMetadataType.TEXT,
        recordsWithValues,
        'non-existent-id',
      );

      expect(result).toBe('value1');
    });
  });

  describe('array field types', () => {
    it('should merge array values', () => {
      const arrayRecords = [
        { value: ['a', 'b'], recordId: 'record1' },
        { value: ['b', 'c'], recordId: PRIORITY_RECORD_ID },
        { value: ['c', 'd'], recordId: 'record3' },
      ];

      const result = mergeFieldValues(
        FieldMetadataType.ARRAY,
        arrayRecords,
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual(['a', 'b', 'c', 'd']);
    });
  });

  describe('arrayable field types', () => {
    it('should merge emails for EMAILS field', () => {
      const emailRecords = [
        {
          value: {
            primaryEmail: 'first@example.com',
            additionalEmails: ['extra1@example.com'],
          },
          recordId: 'record1',
        },
        {
          value: {
            primaryEmail: 'priority@example.com',
            additionalEmails: ['extra2@example.com'],
          },
          recordId: PRIORITY_RECORD_ID,
        },
      ];

      const result = mergeFieldValues(
        FieldMetadataType.EMAILS,
        emailRecords,
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({
        primaryEmail: 'priority@example.com',
        additionalEmails: [
          'first@example.com',
          'extra1@example.com',
          'extra2@example.com',
        ],
      });
    });

    it('should keep the category of the priority record for a shared email', () => {
      const result = mergeFieldValues(
        FieldMetadataType.EMAILS,
        [
          {
            value: {
              primaryEmail: 'shared@example.com',
              additionalEmails: null,
              categories: { 'shared@example.com': 'PERSONAL' },
            },
            recordId: 'record1',
          },
          {
            value: {
              primaryEmail: 'shared@example.com',
              additionalEmails: null,
              categories: { 'shared@example.com': 'WORK' },
            },
            recordId: PRIORITY_RECORD_ID,
          },
        ],
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({
        primaryEmail: 'shared@example.com',
        additionalEmails: null,
        categories: { 'shared@example.com': 'WORK' },
      });
    });

    it('should merge phones for PHONES field', () => {
      const phoneRecords = [
        {
          value: {
            primaryPhoneNumber: '+11234567890',
            primaryPhoneCountryCode: 'US',
            primaryPhoneCallingCode: '+1',
            additionalPhones: [
              {
                number: '+19876543210',
                countryCode: 'US',
                callingCode: '+1',
              },
            ],
          },
          recordId: 'record1',
        },
        {
          value: {
            primaryPhoneNumber: '+14445556666',
            primaryPhoneCountryCode: 'US',
            primaryPhoneCallingCode: '+1',
            additionalPhones: [
              {
                number: '+17778889999',
                countryCode: 'US',
                callingCode: '+1',
              },
            ],
          },
          recordId: PRIORITY_RECORD_ID,
        },
      ];

      const result = mergeFieldValues(
        FieldMetadataType.PHONES,
        phoneRecords,
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({
        primaryPhoneNumber: '+14445556666',
        primaryPhoneCountryCode: 'US',
        primaryPhoneCallingCode: '+1',
        primaryPhoneCategory: null,
        additionalPhones: [
          {
            number: '+11234567890',
            countryCode: 'US',
            callingCode: '+1',
          },
          {
            number: '+19876543210',
            countryCode: 'US',
            callingCode: '+1',
          },
          {
            number: '+17778889999',
            countryCode: 'US',
            callingCode: '+1',
          },
        ],
      });
    });

    it('should merge links for LINKS field', () => {
      const linkRecords = [
        {
          value: {
            primaryLinkUrl: 'https://first.com',
            primaryLinkLabel: 'First Link',
            secondaryLinks: [{ url: 'https://extra1.com', label: 'Extra 1' }],
          },
          recordId: 'record1',
        },
        {
          value: {
            primaryLinkUrl: 'https://priority.com',
            primaryLinkLabel: 'Priority Link',
            secondaryLinks: [{ url: 'https://extra2.com', label: 'Extra 2' }],
          },
          recordId: PRIORITY_RECORD_ID,
        },
      ];

      const result = mergeFieldValues(
        FieldMetadataType.LINKS,
        linkRecords,
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({
        primaryLinkUrl: 'https://priority.com',
        primaryLinkLabel: 'Priority Link',
        secondaryLinks: [
          { url: 'https://first.com', label: 'First Link' },
          { url: 'https://extra1.com', label: 'Extra 1' },
          { url: 'https://extra2.com', label: 'Extra 2' },
        ],
      });
    });
  });

  describe('icon field type', () => {
    it('should keep the other record icon when the priority icon has no name', () => {
      const result = mergeFieldValues(
        FieldMetadataType.ICON,
        [
          {
            value: { name: null, color: 'blue', backgroundColor: null },
            recordId: PRIORITY_RECORD_ID,
          },
          {
            value: { name: 'IconBug', color: 'red', backgroundColor: null },
            recordId: 'record1',
          },
        ],
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({
        name: 'IconBug',
        color: 'red',
        backgroundColor: null,
      });
    });
  });

  describe('avatar field type', () => {
    it('should keep the other record avatar when the priority avatar holds only colors', () => {
      const otherRecordAvatar = {
        iconName: null,
        iconColor: null,
        emoji: '🚀',
        backgroundColor: 'red',
        files: [],
      };

      const result = mergeFieldValues(
        FieldMetadataType.AVATAR,
        [
          {
            value: {
              iconName: null,
              iconColor: 'blue',
              emoji: null,
              backgroundColor: null,
              files: [],
            },
            recordId: PRIORITY_RECORD_ID,
          },
          { value: otherRecordAvatar, recordId: 'record1' },
        ],
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual(otherRecordAvatar);
    });
  });

  describe('currency field type', () => {
    it('should keep the other record amount when the priority currency has no amount', () => {
      const result = mergeFieldValues(
        FieldMetadataType.CURRENCY,
        [
          {
            value: { amountMicros: null, currencyCode: 'USD' },
            recordId: PRIORITY_RECORD_ID,
          },
          {
            value: { amountMicros: 24000000000, currencyCode: 'EUR' },
            recordId: 'record1',
          },
        ],
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({
        amountMicros: 24000000000,
        currencyCode: 'EUR',
      });
    });

    it('should keep a zero priority amount', () => {
      const result = mergeFieldValues(
        FieldMetadataType.CURRENCY,
        [
          {
            value: { amountMicros: 0, currencyCode: 'USD' },
            recordId: PRIORITY_RECORD_ID,
          },
          {
            value: { amountMicros: 24000000000, currencyCode: 'EUR' },
            recordId: 'record1',
          },
        ],
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({ amountMicros: 0, currencyCode: 'USD' });
    });

    it('should keep the priority currency code when no record has an amount', () => {
      const result = mergeFieldValues(
        FieldMetadataType.CURRENCY,
        [
          {
            value: { amountMicros: null, currencyCode: 'EUR' },
            recordId: 'record1',
          },
          {
            value: { amountMicros: null, currencyCode: 'USD' },
            recordId: PRIORITY_RECORD_ID,
          },
        ],
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual({ amountMicros: null, currencyCode: 'USD' });
    });
  });

  describe('rich text field type', () => {
    it('should keep the other record body when the priority body was cleared', () => {
      const otherBody = {
        tiptap:
          '{"type":"doc","content":[{"type":"paragraph","content":[{"type":"text","text":"Notes"}]}]}',
        markdown: 'Notes',
      };

      const result = mergeFieldValues(
        FieldMetadataType.RICH_TEXT,
        [
          {
            value: {
              tiptap: '{"type":"doc","content":[{"type":"paragraph"}]}',
              markdown: '',
            },
            recordId: PRIORITY_RECORD_ID,
          },
          { value: otherBody, recordId: 'record1' },
        ],
        PRIORITY_RECORD_ID,
      );

      expect(result).toEqual(otherBody);
    });
  });
});
