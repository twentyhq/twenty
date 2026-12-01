import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const latestBoardDropIdFamilyState = createAtomFamilyState<
  symbol | null,
  string
>({
  key: 'latestBoardDropIdFamilyState',
  defaultValue: null,
});
