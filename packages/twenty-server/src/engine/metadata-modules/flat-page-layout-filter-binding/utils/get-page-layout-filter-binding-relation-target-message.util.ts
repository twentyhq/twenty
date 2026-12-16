import { msg } from '@lingui/core/macro';

import {
  RECORD_FILTER_FIELD_PATH_FAILURE_REASON,
  type RecordFilterFieldPathFailureReason,
} from 'src/engine/workspace-manager/workspace-migration/workspace-migration-builder/validators/constants/record-filter-field-path-failure-reason.constant';

export const getPageLayoutFilterBindingRelationTargetMessage = (
  failureReason: RecordFilterFieldPathFailureReason | undefined,
) =>
  failureReason ===
  RECORD_FILTER_FIELD_PATH_FAILURE_REASON.NOT_A_TRAVERSABLE_RELATION
    ? msg`Choose a relation field to filter on a related record.`
    : msg`Choose an active field on the related record.`;
