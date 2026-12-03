import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useComponentInstanceStateContext } from '@/ui/utilities/state/component-state/hooks/useComponentInstanceStateContext';

// Each surface owns its context store, so imperative store access must resolve which one.
export const useContextStoreInstanceId = () => {
  const panePagePointers = useAtomStateValue(panePagePointersSelector);

  return (
    useComponentInstanceStateContext(ContextStoreComponentInstanceContext)
      ?.instanceId ?? panePagePointers.main
  );
};
