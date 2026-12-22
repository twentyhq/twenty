import { useStore } from 'jotai';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useGlobalHotkeys } from '@/ui/utilities/hotkey/hooks/useGlobalHotkeys';

export const OpenInFullPageShortcutEffect = () => {
  const store = useStore();
  const pane = useContext(PaneContext);

  const openInFullPageUnlessSidePanelIsOpened = () => {
    if (!isDefined(pane) || store.get(isSidePanelOpenedState.atom)) {
      return;
    }

    pane.openInFullPage();
  };

  useGlobalHotkeys({
    keys: ['ctrl+Enter,meta+Enter'],
    callback: openInFullPageUnlessSidePanelIsOpened,
    containsModifier: true,
    dependencies: [pane, store],
    options: {
      enableOnFormTags: false,
      enableOnContentEditable: false,
    },
  });

  return null;
};
