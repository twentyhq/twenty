import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const pendingViewSaveFamilyState = createAtomFamilyState<
  Promise<void> | null,
  { viewId: string }
>({
  key: 'pendingViewSaveFamilyState',
  defaultValue: null,
});
