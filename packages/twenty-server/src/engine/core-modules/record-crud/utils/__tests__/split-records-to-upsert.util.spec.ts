import { FieldMetadataType, type ObjectRecord } from 'twenty-shared/types';

import { type ConflictingFieldGroup } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { splitRecordsToUpsert } from 'src/engine/core-modules/record-crud/utils/split-records-to-upsert.util';

const COMPANY_CONFLICTING_FIELD_GROUPS: ConflictingFieldGroup[] = [
  {
    baseFields: ['id'],
    conflictingProperties: [
      { fullPath: 'id', column: 'id', fieldType: FieldMetadataType.UUID },
    ],
  },
  {
    baseFields: ['domainName'],
    conflictingProperties: [
      {
        fullPath: 'domainName.primaryLinkUrl',
        column: 'domainNamePrimaryLinkUrl',
        fieldType: FieldMetadataType.LINKS,
      },
    ],
  },
];

const PERSON_CONFLICTING_FIELD_GROUPS: ConflictingFieldGroup[] = [
  {
    baseFields: ['id'],
    conflictingProperties: [
      { fullPath: 'id', column: 'id', fieldType: FieldMetadataType.UUID },
    ],
  },
  {
    baseFields: ['emails'],
    conflictingProperties: [
      {
        fullPath: 'emails.primaryEmail',
        column: 'emailsPrimaryEmail',
        fieldType: FieldMetadataType.EMAILS,
      },
    ],
  },
];

const ACME: PartialObjectRecordWithId = {
  id: 'acme-id',
  name: 'Acme Tools',
  employees: 40,
  deletedAt: null,
};

const ALPHA: PartialObjectRecordWithId = {
  id: 'alpha-id',
  emails: { primaryEmail: 'alpha@example.com', additionalEmails: [] },
  jobTitle: 'Head of Sales',
  deletedAt: null,
};

const splitCompanies = ({
  records,
  existingCompanies = [ACME],
  shouldPreserveExistingRecords = true,
  shouldUpdateRecordsMatchedByLabel = false,
}: {
  records: Partial<ObjectRecord>[];
  existingCompanies?: PartialObjectRecordWithId[];
  shouldPreserveExistingRecords?: boolean;
  shouldUpdateRecordsMatchedByLabel?: boolean;
}) =>
  splitRecordsToUpsert({
    records,
    processedRecords: records,
    conflictingFieldGroups: COMPANY_CONFLICTING_FIELD_GROUPS,
    shouldPreserveExistingRecords,
    shouldUpdateRecordsMatchedByLabel,
    existingRecordsMatchedByUniqueField: [],
    labelFieldName: 'name',
    existingRecordsWithSameLabel: existingCompanies,
  });

const splitPeople = ({
  records,
  shouldPreserveExistingRecords = true,
}: {
  records: Partial<ObjectRecord>[];
  shouldPreserveExistingRecords?: boolean;
}) =>
  splitRecordsToUpsert({
    records,
    processedRecords: records,
    conflictingFieldGroups: PERSON_CONFLICTING_FIELD_GROUPS,
    shouldPreserveExistingRecords,
    shouldUpdateRecordsMatchedByLabel: false,
    existingRecordsMatchedByUniqueField: shouldPreserveExistingRecords
      ? [ALPHA]
      : [],
    labelFieldName: undefined,
    existingRecordsWithSameLabel: [],
  });

describe('splitRecordsToUpsert', () => {
  describe('records matched through a unique field', () => {
    it('should not write a row that would change the existing record', () => {
      const split = splitPeople({
        records: [
          {
            emails: { primaryEmail: 'alpha@example.com' },
            jobTitle: 'Former employee',
          },
        ],
      });

      expect(split.recordsToWrite).toEqual([]);
      expect(split.skippedExistingRecords).toEqual([ALPHA]);
    });

    it('should count a row identical to the existing record as unchanged', () => {
      const split = splitPeople({
        records: [
          {
            emails: { primaryEmail: 'alpha@example.com' },
            jobTitle: 'Head of Sales',
          },
        ],
      });

      expect(split.recordsToWrite).toEqual([]);
      expect(split.unchangedExistingRecords).toEqual([ALPHA]);
    });

    it('should still write a row that names the record by its id', () => {
      const rowWithId = { id: 'alpha-id', jobTitle: 'Former employee' };

      expect(splitPeople({ records: [rowWithId] }).recordsToWrite).toEqual([
        rowWithId,
      ]);
    });

    it('should write every row when existing records are not preserved', () => {
      const row = {
        emails: { primaryEmail: 'alpha@example.com' },
        jobTitle: 'Former employee',
      };

      expect(
        splitPeople({ records: [row], shouldPreserveExistingRecords: false }),
      ).toEqual({
        recordsToWrite: [row],
        unchangedExistingRecords: [],
        skippedExistingRecords: [],
        ambiguousLabels: [],
        repeatedLabels: [],
      });
    });

    it('should write the row as it was sent, not as it was normalised for matching', () => {
      const sentRow = { emails: { primaryEmail: 'New@Example.com' } };

      const split = splitRecordsToUpsert({
        records: [sentRow],
        processedRecords: [{ emails: { primaryEmail: 'new@example.com' } }],
        conflictingFieldGroups: PERSON_CONFLICTING_FIELD_GROUPS,
        shouldPreserveExistingRecords: true,
        shouldUpdateRecordsMatchedByLabel: false,
        existingRecordsMatchedByUniqueField: [ALPHA],
        labelFieldName: undefined,
        existingRecordsWithSameLabel: [],
      });

      expect(split.recordsToWrite).toEqual([sentRow]);
    });
  });

  describe('records matched by label', () => {
    it('should reuse the existing record instead of writing a second one', () => {
      const split = splitCompanies({
        records: [{ name: 'Acme Tools' }, { name: 'Borel' }],
      });

      expect(split.recordsToWrite).toEqual([{ name: 'Borel' }]);
      expect(split.unchangedExistingRecords).toEqual([ACME]);
    });

    it('should ignore case and spacing', () => {
      const split = splitCompanies({ records: [{ name: '  acme   TOOLS ' }] });

      expect(split.recordsToWrite).toEqual([]);
      expect(split.unchangedExistingRecords).toEqual([ACME]);
    });

    it('should keep one row when a name appears twice in the file', () => {
      const split = splitCompanies({
        records: [{ name: 'Borel' }, { name: 'borel ' }, { name: 'Cado' }],
        existingCompanies: [],
      });

      expect(split.recordsToWrite).toEqual([
        { name: 'Borel' },
        { name: 'Cado' },
      ]);
      expect(split.repeatedLabels).toEqual(['borel']);
    });

    it('should not guess when several existing records share the name', () => {
      const split = splitCompanies({
        records: [{ name: 'Acme Tools' }],
        existingCompanies: [ACME, { ...ACME, id: 'other-acme-id' }],
      });

      expect(split.recordsToWrite).toEqual([]);
      expect(split.unchangedExistingRecords).toEqual([]);
      expect(split.ambiguousLabels).toEqual(['Acme Tools']);
    });

    it('should write a new record when the only match is deleted', () => {
      const split = splitCompanies({
        records: [{ name: 'Acme Tools' }],
        existingCompanies: [{ ...ACME, deletedAt: '2026-12-01T00:00:00.000Z' }],
      });

      expect(split.recordsToWrite).toEqual([{ name: 'Acme Tools' }]);
    });

    it('should leave rows that carry a unique value to the unique match', () => {
      const rowWithDomain = {
        name: 'Acme Tools',
        domainName: { primaryLinkUrl: 'acme-tools.example' },
      };

      expect(
        splitCompanies({ records: [rowWithDomain] }).recordsToWrite,
      ).toEqual([rowWithDomain]);
    });

    it('should treat an empty unique value as missing', () => {
      const split = splitCompanies({
        records: [{ name: 'Acme Tools', domainName: { primaryLinkUrl: '' } }],
        existingCompanies: [{ ...ACME, domainName: { primaryLinkUrl: '' } }],
      });

      expect(split.recordsToWrite).toEqual([]);
      expect(split.unchangedExistingRecords).toHaveLength(1);
    });

    it('should not write a row that would change the existing record', () => {
      const split = splitCompanies({
        records: [{ name: 'acme tools', employees: 90 }],
      });

      expect(split.recordsToWrite).toEqual([]);
      expect(split.skippedExistingRecords).toEqual([ACME]);
    });

    it('should not write a row that would change the existing record when updating was not asked for', () => {
      const split = splitCompanies({
        records: [{ name: 'acme tools', employees: 90 }],
        shouldPreserveExistingRecords: false,
      });

      expect(split.recordsToWrite).toEqual([]);
      expect(split.skippedExistingRecords).toEqual([ACME]);
    });

    it('should update the existing record by id, keeping its spelling, when updating was asked for', () => {
      const split = splitCompanies({
        records: [{ name: 'acme tools', employees: 90 }],
        shouldPreserveExistingRecords: false,
        shouldUpdateRecordsMatchedByLabel: true,
      });

      expect(split.recordsToWrite).toEqual([
        { id: 'acme-id', name: 'Acme Tools', employees: 90 },
      ]);
    });

    it('should not match by label when no label field is given', () => {
      const split = splitRecordsToUpsert({
        records: [{ name: 'Acme Tools' }, { name: 'acme tools' }],
        processedRecords: [{ name: 'Acme Tools' }, { name: 'acme tools' }],
        conflictingFieldGroups: COMPANY_CONFLICTING_FIELD_GROUPS,
        shouldPreserveExistingRecords: true,
        shouldUpdateRecordsMatchedByLabel: false,
        existingRecordsMatchedByUniqueField: [],
        labelFieldName: undefined,
        existingRecordsWithSameLabel: [ACME],
      });

      expect(split.recordsToWrite).toEqual([
        { name: 'Acme Tools' },
        { name: 'acme tools' },
      ]);
    });
  });
});
