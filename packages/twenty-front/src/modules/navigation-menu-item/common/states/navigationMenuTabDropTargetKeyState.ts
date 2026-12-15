import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const navigationMenuTabDropTargetKeyState = createAtomState<
  string | null
>({
  key: 'navigationMenuTabDropTargetKeyState',
  defaultValue: null,
});
