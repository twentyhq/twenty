import { buildUpsertManyRecordsMessage } from 'src/engine/core-modules/record-crud/utils/build-upsert-many-records-message.util';

const UPSERTED_RECORDS_MESSAGE =
  'Upserted 3 records in company (created: 2, updated: 1)';

describe('buildUpsertManyRecordsMessage', () => {
  it('should only report the upserted records when every row was written', () => {
    expect(
      buildUpsertManyRecordsMessage({
        upsertedRecordsMessage: UPSERTED_RECORDS_MESSAGE,
        unchangedCount: 0,
        skippedExistingCount: 0,
        ambiguousLabels: [],
        repeatedLabelsCount: 0,
      }),
    ).toBe(UPSERTED_RECORDS_MESSAGE);
  });

  it('should say which rows were not written and what to ask the user', () => {
    expect(
      buildUpsertManyRecordsMessage({
        upsertedRecordsMessage: UPSERTED_RECORDS_MESSAGE,
        unchangedCount: 4,
        skippedExistingCount: 2,
        ambiguousLabels: ['Acme', 'Globex'],
        repeatedLabelsCount: 1,
      }),
    ).toBe(
      `${UPSERTED_RECORDS_MESSAGE}. 4 rows already matched existing records exactly. 2 rows were NOT written because they would change values of existing records; ask the user before sending them again with updateExisting: true. 2 rows were NOT written because several existing records share their name (Acme, Globex); ask the user which one is meant. 1 rows repeated the name of an earlier row and were not written again`,
    );
  });
});
