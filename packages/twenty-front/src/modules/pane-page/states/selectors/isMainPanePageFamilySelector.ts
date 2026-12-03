import { mainPanePageInstanceIdSelector } from '@/pane-page/states/selectors/mainPanePageInstanceIdSelector';
import { createAtomFamilySelector } from '@/ui/utilities/state/jotai/utils/createAtomFamilySelector';

export const isMainPanePageFamilySelector = createAtomFamilySelector<
  boolean,
  string
>({
  key: 'pane-page/isMainPanePageFamilySelector',
  get:
    (panePageInstanceId) =>
    ({ get }) =>
      get(mainPanePageInstanceIdSelector) === panePageInstanceId,
});
