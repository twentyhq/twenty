import { ContextStoreComponentInstanceContext } from '@/context-store/states/contexts/ContextStoreComponentInstanceContext';
import { type NativePageKey } from 'twenty-shared/types';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const contextStoreCurrentNativePageKeyComponentState =
  createAtomComponentState<NativePageKey | null>({
    key: 'contextStoreCurrentNativePageKeyComponentState',
    defaultValue: null,
    componentInstanceContext: ContextStoreComponentInstanceContext,
  });
