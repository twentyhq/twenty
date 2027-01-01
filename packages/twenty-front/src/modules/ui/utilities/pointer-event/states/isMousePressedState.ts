import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const isMousePressedState = createAtomState<boolean>({
  key: 'isMousePressedState',
  defaultValue: false,
});
