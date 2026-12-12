import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const isNavigationMenuTabDraggingState = createAtomState<boolean>({
  key: 'isNavigationMenuTabDraggingState',
  defaultValue: false,
});
