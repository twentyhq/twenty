import { useStore } from 'jotai';

import { useOpenPaneInFullPage } from '@/pane-page/hooks/useOpenPaneInFullPage';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useGlobalHotkeys } from '@/ui/utilities/hotkey/hooks/useGlobalHotkeys';

export const OpenInFullPageShortcutEffect = () => {
  const store = useStore();
  const openInFullPage = useOpenPaneInFullPage();

  const openInFullPageUnlessSidePanelIsOpened = () => {
    // An open side panel has its own cmd+enter
    if (store.get(isSidePanelOpenedState.atom)) {
      return;
    }

    openInFullPage();
  };

  useGlobalHotkeys({
    keys: ['ctrl+Enter,meta+Enter'],
    callback: openInFullPageUnlessSidePanelIsOpened,
    containsModifier: true,
    dependencies: [openInFullPage, store],
    options: {
      // Fields and composers being edited keep cmd+enter for themselves
      enableOnFormTags: false,
      enableOnContentEditable: false,
    },
  });

  return null;
};
