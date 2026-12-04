import { DEFAULT_CONTEXT_STORE } from '@/context-store/constants/DefaultContextStore';
import { type ContextStore } from '@/context-store/types/ContextStore';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const contextStoreFamilyState = createAtomFamilyState<
  ContextStore,
  string
>({
  key: 'contextStoreFamilyState',
  defaultValue: DEFAULT_CONTEXT_STORE,
});
