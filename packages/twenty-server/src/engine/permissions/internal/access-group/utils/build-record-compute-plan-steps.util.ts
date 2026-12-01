/* @license Enterprise */

import chunk from 'lodash.chunk';

import { RECOMPUTE_BATCH_SIZE } from 'src/engine/permissions/internal/access-group/constants/recompute-batch-size.constant';
import { type RecordsAccessGroupComputePlanStep } from 'src/engine/permissions/internal/access-group/types/records-access-group-compute-plan-step.type';
import { type RelatedRecords } from 'src/engine/permissions/types/related-records.type';

export const buildRecordComputePlanSteps = (
  relatedRecords: RelatedRecords[],
): RecordsAccessGroupComputePlanStep[] =>
  relatedRecords.flatMap(
    ({ objectMetadataId, recordIds, fromRelatedObjectMetadataIds = [] }) =>
      chunk(recordIds, RECOMPUTE_BATCH_SIZE).map((recordIdsBatch) => ({
        type: 'records' as const,
        objectMetadataId,
        recordIds: recordIdsBatch,
        fromRelatedObjectMetadataIds,
        isComputed: false,
      })),
  );
