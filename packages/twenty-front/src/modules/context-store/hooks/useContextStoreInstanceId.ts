import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { useAvailableComponentInstanceIdOrThrow } from '@/ui/utilities/state/component-state/hooks/useAvailableComponentInstanceIdOrThrow';

// Each surface owns its context store, so imperative store access must resolve which one.
export const useContextStoreInstanceId = () =>
  useAvailableComponentInstanceIdOrThrow(ContextStoreComponentInstanceContext);
