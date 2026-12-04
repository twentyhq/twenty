import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const resizablePanelWidthChangeSourcesState = createAtomState<string[]>({
  key: 'resizablePanelWidthChangeSourcesState',
  defaultValue: [],
});
