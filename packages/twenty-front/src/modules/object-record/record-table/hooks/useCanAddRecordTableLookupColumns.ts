import { useCanPersistViewChanges } from '@/views/hooks/useCanPersistViewChanges';
import { useGetCurrentViewOnly } from '@/views/hooks/useGetCurrentViewOnly';
import { isDefined, isWidgetViewType } from 'twenty-shared/utils';

// Widget views save their columns by field, so they cannot hold extra columns
export const useCanAddRecordTableLookupColumns = () => {
  const { canPersistChanges } = useCanPersistViewChanges();
  const { currentView } = useGetCurrentViewOnly();

  return (
    canPersistChanges &&
    isDefined(currentView) &&
    !isWidgetViewType(currentView.type)
  );
};
