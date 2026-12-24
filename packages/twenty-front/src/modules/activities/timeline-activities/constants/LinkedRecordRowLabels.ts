import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

import { getCallKind } from '@/activities/timeline-activities/rows/call/utils/getCallKind';
import { type LinkedRecordRowLabel } from '@/activities/timeline-activities/types/LinkedRecordRowLabel';

export const LINKED_RECORD_ROW_LABELS: Partial<
  Record<string, LinkedRecordRowLabel>
> = {
  [STANDARD_OBJECTS.call.universalIdentifier]: {
    fieldNames: ['direction', 'status'],
    getLabel: ({ direction, status }) =>
      getCallKind({ direction, status }).rowLabel,
  },
};
