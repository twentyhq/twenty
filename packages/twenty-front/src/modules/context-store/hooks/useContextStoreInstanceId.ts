import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { mainPanePageInstanceIdSelector } from '@/pane-page/states/selectors/mainPanePageInstanceIdSelector';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useComponentInstanceStateContext } from '@/ui/utilities/state/component-state/hooks/useComponentInstanceStateContext';

// Each surface owns its context store, so imperative store access must resolve which one.
export const useContextStoreInstanceId = () => {
  const mainPanePageInstanceId = useAtomStateValue(
    mainPanePageInstanceIdSelector,
  );

  return (
    useComponentInstanceStateContext(ContextStoreComponentInstanceContext)
      ?.instanceId ?? mainPanePageInstanceId
  );
};
