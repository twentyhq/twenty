import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const navigationMenuTabIdToPickIconState = createAtomState<
  string | null
>({
  key: 'navigationMenuTabIdToPickIconState',
  defaultValue: null,
});
