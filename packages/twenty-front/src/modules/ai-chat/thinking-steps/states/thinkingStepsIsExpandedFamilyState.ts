import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const thinkingStepsIsExpandedFamilyState = createAtomFamilyState<
  boolean,
  string
>({
  key: 'thinkingStepsIsExpandedFamilyState',
  defaultValue: false,
});
