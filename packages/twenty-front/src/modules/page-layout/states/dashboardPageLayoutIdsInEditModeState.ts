import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const dashboardPageLayoutIdsInEditModeState = createAtomState<string[]>({
  key: 'dashboardPageLayoutIdsInEditModeState',
  defaultValue: [],
});
