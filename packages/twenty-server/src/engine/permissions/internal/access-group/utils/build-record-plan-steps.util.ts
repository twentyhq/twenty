/* @license Enterprise */

import chunk from 'lodash.chunk';

import { RECOMPUTE_BATCH_SIZE } from 'src/engine/permissions/internal/access-group/constants/recompute-batch-size.constant';
import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { type RelatedRecords } from 'src/engine/permissions/internal/types/related-records.type';

export const buildRecordPlanSteps = (
  relatedRecords: RelatedRecords[],
): RecordAccessGroupPlanRecordStep[] =>
  relatedRecords.flatMap(
    ({ objectMetadataId, recordIds, fromRelatedObjectMetadataIds = [] }) =>
      chunk(recordIds, RECOMPUTE_BATCH_SIZE).map((recordIdsBatch) => ({
        type: 'record' as const,
        objectMetadataId,
        recordIds: recordIdsBatch,
        fromRelatedObjectMetadataIds,
        isComputed: false,
      })),
  );
