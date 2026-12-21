import { useStore } from 'jotai';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { useRecordIndexContextOrUndefined } from '@/object-record/record-index/contexts/RecordIndexContext';
import { getRestoredRecordIndexId } from '@/object-record/record-index/utils/getRestoredRecordIndexId';

export const useIsRecordIndexRestoredFromSplitView = () => {
  const store = useStore();
  const recordIndexId = useRecordIndexContextOrUndefined()?.recordIndexId;
  const [restoredRecordIndexId] = useState(() =>
    isDefined(recordIndexId)
      ? getRestoredRecordIndexId({ store, recordIndexId })
      : undefined,
  );

  return (
    isDefined(restoredRecordIndexId) && restoredRecordIndexId === recordIndexId
  );
};
