import { FieldMetadataType } from 'twenty-shared/types';

import { type ConflictingFieldGroup } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';
import { matchRecordsToInsertByLabel } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/match-records-to-insert-by-label.util';
import { preserveExistingRecordsMatchedWithoutId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/preserve-existing-records-matched-without-id.util';

const CONFLICTING_FIELD_GROUPS: ConflictingFieldGroup[] = [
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

const ACME: PartialObjectRecordWithId = {
  id: 'acme-id',
  name: 'Acme Tools',
  employees: 40,
  deletedAt: null,
};

const matchByName = (
  recordsToInsert: Record<string, unknown>[],
  existingRecordsWithSameLabel: PartialObjectRecordWithId[],
) =>
  matchRecordsToInsertByLabel({
    recordsToInsert,
    labelFieldName: 'name',
    conflictingFieldGroups: CONFLICTING_FIELD_GROUPS,
    existingRecordsWithSameLabel,
  });

describe('matchRecordsToInsertByLabel', () => {
  it('should reuse the existing record instead of inserting a second one', () => {
    const result = matchByName(
      [{ name: 'Acme Tools' }, { name: 'Borel' }],
      [ACME],
    );

    expect(result.recordsToInsert).toEqual([{ name: 'Borel' }]);
    expect(result.recordsMatchedByLabel).toEqual([
      { id: 'acme-id', name: 'Acme Tools' },
    ]);
  });

  it('should ignore case and spacing and keep the existing spelling', () => {
    const result = matchByName([{ name: '  acme   TOOLS ' }], [ACME]);

    expect(result.recordsToInsert).toEqual([]);
    expect(result.recordsMatchedByLabel).toEqual([
      { id: 'acme-id', name: 'Acme Tools' },
    ]);
  });

  it('should keep one row when a name appears twice in the file', () => {
    const result = matchByName(
      [{ name: 'Borel' }, { name: 'borel ' }, { name: 'Cado' }],
      [],
    );

    expect(result.recordsToInsert).toEqual([
      { name: 'Borel' },
      { name: 'Cado' },
    ]);
    expect(result.repeatedLabels).toEqual(['borel']);
  });

  it('should not guess when several existing records share the name', () => {
    const result = matchByName(
      [{ name: 'Acme Tools' }],
      [ACME, { ...ACME, id: 'other-acme-id' }],
    );

    expect(result.recordsToInsert).toEqual([]);
    expect(result.recordsMatchedByLabel).toEqual([]);
    expect(result.ambiguousLabels).toEqual(['Acme Tools']);
  });

  it('should create a new record when the only match is deleted', () => {
    const result = matchByName(
      [{ name: 'Acme Tools' }],
      [{ ...ACME, deletedAt: '2026-12-01T00:00:00.000Z' }],
    );

    expect(result.recordsToInsert).toEqual([{ name: 'Acme Tools' }]);
    expect(result.recordsMatchedByLabel).toEqual([]);
  });

  it('should leave rows that carry a unique value to the unique match', () => {
    const rowWithDomain = {
      name: 'Acme Tools',
      domainName: { primaryLinkUrl: 'acme-tools.example' },
    };

    const result = matchByName([rowWithDomain], [ACME]);

    expect(result.recordsToInsert).toEqual([rowWithDomain]);
    expect(result.recordsMatchedByLabel).toEqual([]);
  });

  it('should treat an empty unique value as missing', () => {
    const result = matchByName(
      [{ name: 'Acme Tools', domainName: { primaryLinkUrl: '' } }],
      [ACME],
    );

    expect(result.recordsMatchedByLabel).toHaveLength(1);
  });

  describe('combined with the overwrite guard', () => {
    const { recordsMatchedByLabel } = matchByName(
      [{ name: 'acme tools', employees: 90 }],
      [ACME],
    );
    const preserve = (shouldPreserve: boolean) =>
      preserveExistingRecordsMatchedWithoutId({
        shouldPreserve,
        matchedRecords: recordsMatchedByLabel,
        existingRecords: [ACME],
        existingRecordIdsMatchedWithoutId: ['acme-id'],
      });

    it('should leave the existing record untouched and report the row', () => {
      expect(preserve(true)).toEqual({
        recordsToUpdate: [],
        preservedExistingRecords: [
          { existingRecord: ACME, wouldHaveChanged: true },
        ],
      });
    });

    it('should count a name-only row as unchanged', () => {
      const nameOnly = matchByName([{ name: 'ACME TOOLS' }], [ACME]);

      expect(
        preserveExistingRecordsMatchedWithoutId({
          shouldPreserve: true,
          matchedRecords: nameOnly.recordsMatchedByLabel,
          existingRecords: [ACME],
          existingRecordIdsMatchedWithoutId: ['acme-id'],
        }).preservedExistingRecords,
      ).toEqual([{ existingRecord: ACME, wouldHaveChanged: false }]);
    });

    it('should update the existing record when the user opted in', () => {
      expect(preserve(false)).toEqual({
        recordsToUpdate: [{ id: 'acme-id', name: 'Acme Tools', employees: 90 }],
        preservedExistingRecords: [],
      });
    });
  });
});
