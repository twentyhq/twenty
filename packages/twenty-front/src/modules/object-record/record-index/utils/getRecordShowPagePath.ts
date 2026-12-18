import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

import { type RecordShowPageDestination } from '@/object-record/record-index/types/RecordShowPageDestination';

export const getRecordShowPagePath = (
  destination: RecordShowPageDestination,
) => {
  if ('recordShowPagePath' in destination) {
    return destination.recordShowPagePath;
  }

  return getAppPath(AppPath.RecordShowPage, {
    objectNameSingular: destination.objectNameSingular,
    objectRecordId: destination.recordId,
  });
};
