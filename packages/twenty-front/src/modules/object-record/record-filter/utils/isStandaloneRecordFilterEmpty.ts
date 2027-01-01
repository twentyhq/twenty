import { isDefined } from 'twenty-shared/utils';

import { type RecordFilter } from '@/object-record/record-filter/types/RecordFilter';
import { isRecordFilterConsideredEmpty } from '@/object-record/record-filter/utils/isRecordFilterConsideredEmpty';

export const isStandaloneRecordFilterEmpty = (recordFilter: RecordFilter) =>
  !isDefined(recordFilter.recordFilterGroupId) &&
  isRecordFilterConsideredEmpty(recordFilter);
