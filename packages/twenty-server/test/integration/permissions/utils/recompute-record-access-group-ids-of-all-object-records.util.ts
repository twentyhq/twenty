import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { type RecordAccessGroupComputationService } from 'src/engine/permissions/internal/access-group/services/record-access-group-computation.service';

export const recomputeRecordAccessGroupIdsOfAllObjectRecords = async ({
  workspaceId,
  objectMetadataId,
}: {
  workspaceId: string;
  objectMetadataId: string;
}): Promise<void> => {
  const recordAccessGroupComputationService =
    getAppProviderByClassName<RecordAccessGroupComputationService>(
      'RecordAccessGroupComputationService',
    );
  const recordsToRecompute =
    await recordAccessGroupComputationService.findRecordsToRecompute({
      workspaceId,
      objectMetadataId,
    });

  if (!isDefined(recordsToRecompute)) {
    return;
  }

  let recordIds =
    await recordAccessGroupComputationService.findRecordIdsToRecompute({
      workspaceId,
      recordsToRecompute,
      afterRecordId: null,
    });

  while (isNonEmptyArray(recordIds)) {
    await recordAccessGroupComputationService.recomputeRecordAccessGroupIdsOfRecords(
      { workspaceId, objectMetadataId, recordIds },
    );
    recordIds =
      await recordAccessGroupComputationService.findRecordIdsToRecompute({
        workspaceId,
        recordsToRecompute,
        afterRecordId: recordIds[recordIds.length - 1],
      });
  }
};
