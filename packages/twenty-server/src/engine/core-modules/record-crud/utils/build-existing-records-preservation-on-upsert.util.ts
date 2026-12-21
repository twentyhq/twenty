import { isDefined } from 'twenty-shared/utils';

import { type ExistingRecordsPreservationOnUpsert } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/existing-records-preservation-on-upsert.type';

export const buildExistingRecordsPreservationOnUpsert = ({
  updateExisting,
  isMatchingByLabel,
}: {
  updateExisting: boolean | undefined;
  isMatchingByLabel: boolean;
}): ExistingRecordsPreservationOnUpsert | undefined => {
  if (updateExisting === false) {
    return { scope: 'MATCHED_WITHOUT_ID', preservedExistingRecords: [] };
  }

  // A label is not unique, so a record matched by it alone is only overwritten on an explicit request
  if (!isDefined(updateExisting) && isMatchingByLabel) {
    return { scope: 'MATCHED_BY_LABEL', preservedExistingRecords: [] };
  }

  return undefined;
};
