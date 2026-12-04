import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const isResizablePanelWidthChangingState = createAtomState<boolean>({
  key: 'isResizablePanelWidthChangingState',
  defaultValue: false,
});
