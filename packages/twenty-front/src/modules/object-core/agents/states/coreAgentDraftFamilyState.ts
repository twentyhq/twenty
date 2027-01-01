import { type CoreAgentFormValues } from '@/object-core/agents/validation-schemas/coreAgentFormSchema';
import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const coreAgentDraftFamilyState = createAtomFamilyState<
  CoreAgentFormValues | undefined,
  string
>({
  key: 'coreAgentDraftFamilyState',
  defaultValue: undefined,
});
