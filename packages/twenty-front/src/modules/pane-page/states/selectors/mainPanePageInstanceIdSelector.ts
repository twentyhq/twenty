import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const mainPanePageInstanceIdSelector = createAtomSelector<string>({
  key: 'pane-page/mainPanePageInstanceIdSelector',
  get: ({ get }) => get(panePagePointersSelector).main,
});
