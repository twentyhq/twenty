import { panePagePointersSelector } from '@/pane-page/states/selectors/panePagePointersSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

export const mainPanePageIdSelector = createAtomSelector<string>({
  key: 'pane-page/mainPanePageIdSelector',
  get: ({ get }) => get(panePagePointersSelector).main,
});
