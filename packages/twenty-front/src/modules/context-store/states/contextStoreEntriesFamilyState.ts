import { DEFAULT_CONTEXT_STORE_ENTRY } from '@/context-store/constants/DefaultContextStoreEntry';
import { type ContextStoreEntry } from '@/context-store/types/ContextStoreEntry';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const contextStoreEntriesFamilyState = createAtomFamilyState<
  ContextStoreEntry,
  string
>({
  key: 'contextStoreEntriesFamilyState',
  defaultValue: DEFAULT_CONTEXT_STORE_ENTRY,
});
