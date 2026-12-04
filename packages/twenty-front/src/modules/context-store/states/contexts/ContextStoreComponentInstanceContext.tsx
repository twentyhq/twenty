import { MAIN_CONTEXT_STORE_INSTANCE_ID } from '@/context-store/constants/MainContextStoreInstanceId';
import { createComponentInstanceContext } from '@/ui/utilities/state/component-state/utils/createComponentInstanceContext';

export const ContextStoreComponentInstanceContext =
  createComponentInstanceContext({
    instanceId: MAIN_CONTEXT_STORE_INSTANCE_ID,
  });
