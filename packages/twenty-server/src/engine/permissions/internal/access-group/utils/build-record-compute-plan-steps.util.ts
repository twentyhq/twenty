/* @license Enterprise */

import chunk from 'lodash.chunk';

import { RECOMPUTE_BATCH_SIZE } from 'src/engine/permissions/internal/access-group/constants/recompute-batch-size.constant';
import { type AccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/access-group-compute-plan-step.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';

export const buildRecordComputePlanSteps = (
  relatedRecords: RelatedRecords[],
): AccessGroupComputePlanStep[] =>
  relatedRecords.flatMap(
    ({ objectMetadataId, recordIds, fromRelatedObjectMetadataIds = [] }) =>
      chunk(recordIds, RECOMPUTE_BATCH_SIZE).map((recordIdsBatch) => ({
        objectMetadataId,
        recordIds: recordIdsBatch,
        fromRelatedObjectMetadataIds,
        plannedRecordCount: recordIdsBatch.length,
        computedRecordCount: 0,
        isComputed: false,
      })),
  );
