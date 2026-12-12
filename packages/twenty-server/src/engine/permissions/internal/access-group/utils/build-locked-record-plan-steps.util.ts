/* @license Enterprise */

import { type RecordAccessGroupPlanRecordStep } from 'src/engine/permissions/internal/access-group/types/record-access-group-plan-record-step.type';
import { buildRecordPlanSteps } from 'src/engine/permissions/internal/access-group/utils/build-record-plan-steps.util';

const MAX_LOCKED_RECORDS_ATTEMPTS = 5;
const LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS = 1_000;

export const buildLockedRecordPlanSteps = ({
  objectMetadataId,
  lockedRecordIds,
  fromRelatedObjectMetadataIds,
  attemptCount,
}: {
  objectMetadataId: string;
  lockedRecordIds: string[];
  fromRelatedObjectMetadataIds: string[];
  attemptCount: number;
}): RecordAccessGroupPlanRecordStep[] => {
  const lockedRetry = {
    attemptCount,
    retryAt:
      Date.now() +
      LOCKED_RECORDS_FIRST_RETRY_DELAY_MILLISECONDS * 2 ** (attemptCount - 1),
    isExhausted: attemptCount >= MAX_LOCKED_RECORDS_ATTEMPTS,
  };

  return buildRecordPlanSteps([
    {
      objectMetadataId,
      recordIds: lockedRecordIds,
      fromRelatedObjectMetadataIds,
    },
  ]).map((step) => ({ ...step, lockedRetry }));
};
