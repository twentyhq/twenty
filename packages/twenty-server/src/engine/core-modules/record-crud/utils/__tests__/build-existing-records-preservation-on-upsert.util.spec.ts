import { buildExistingRecordsPreservationOnUpsert } from 'src/engine/core-modules/record-crud/utils/build-existing-records-preservation-on-upsert.util';

describe('buildExistingRecordsPreservationOnUpsert', () => {
  it.each([true, false])(
    'should preserve every record matched without its id when updateExisting is false (matching by label: %s)',
    (isMatchingByLabel) => {
      expect(
        buildExistingRecordsPreservationOnUpsert({
          updateExisting: false,
          isMatchingByLabel,
        }),
      ).toEqual({ scope: 'MATCHED_WITHOUT_ID', preservedExistingRecords: [] });
    },
  );

  it('should preserve records matched by label only when updateExisting is omitted', () => {
    expect(
      buildExistingRecordsPreservationOnUpsert({
        updateExisting: undefined,
        isMatchingByLabel: true,
      }),
    ).toEqual({ scope: 'MATCHED_BY_LABEL', preservedExistingRecords: [] });
  });

  it('should preserve nothing when updateExisting is omitted and nothing is matched by label', () => {
    expect(
      buildExistingRecordsPreservationOnUpsert({
        updateExisting: undefined,
        isMatchingByLabel: false,
      }),
    ).toBeUndefined();
  });

  it.each([true, false])(
    'should preserve nothing when updateExisting is true (matching by label: %s)',
    (isMatchingByLabel) => {
      expect(
        buildExistingRecordsPreservationOnUpsert({
          updateExisting: true,
          isMatchingByLabel,
        }),
      ).toBeUndefined();
    },
  );
});
