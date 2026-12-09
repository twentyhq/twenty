import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const workflowCodeFieldsDynamicEnumDefaultValueFamilyState =
  createAtomFamilyState<string | null, string>({
    key: 'workflowCodeFieldsDynamicEnumDefaultValueFamilyState',
    defaultValue: null,
  });
