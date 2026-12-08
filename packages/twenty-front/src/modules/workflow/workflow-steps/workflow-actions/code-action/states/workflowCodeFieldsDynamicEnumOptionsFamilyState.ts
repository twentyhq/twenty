import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const workflowCodeFieldsDynamicEnumOptionsFamilyState =
  createAtomFamilyState<SelectOption[], string>({
    key: 'workflowCodeFieldsDynamicEnumOptionsFamilyState',
    defaultValue: [],
  });
