import { type PartialObjectRecordWithId } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/partial-object-record-with-id.type';

export type ExistingRecordPreservedOnUpsert = {
  existingRecord: PartialObjectRecordWithId;
  wouldHaveChanged: boolean;
};
