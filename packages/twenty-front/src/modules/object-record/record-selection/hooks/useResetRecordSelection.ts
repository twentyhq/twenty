import { RecordSelectionComponentInstanceContext } from '@/object-record/record-selection/states/contexts/RecordSelectionComponentInstanceContext';
import { useResetRecordSelectionAtIndex } from '@/object-record/record-selection/hooks/useResetRecordSelectionAtIndex';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';
import { useCallback } from 'react';

export const useResetRecordSelection = (recordIndexId?: string) => {
  const instanceId = useAvailableComponentInstanceIdOrThrow(
    RecordSelectionComponentInstanceContext,
    recordIndexId,
  );
  const resetRecordSelectionAtIndex = useResetRecordSelectionAtIndex();

  const resetRecordSelection = useCallback(
    () => resetRecordSelectionAtIndex(instanceId),
    [resetRecordSelectionAtIndex, instanceId],
  );

  return { resetRecordSelection };
};
