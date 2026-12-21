import { type ExistingRecordPreservedOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/existing-record-preserved-on-upsert.type';

export type ExistingRecordsPreservationOnUpsert = {
  scope: 'MATCHED_WITHOUT_ID' | 'MATCHED_BY_LABEL';
  preservedExistingRecords: ExistingRecordPreservedOnUpsert[];
};
