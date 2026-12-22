import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const sidePanelSlideOffsetState = createAtomState({
  key: 'side-panel/sidePanelSlideOffsetState',
  defaultValue: 0,
});
