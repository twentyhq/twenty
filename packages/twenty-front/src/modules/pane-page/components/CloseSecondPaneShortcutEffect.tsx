import { useContext } from 'react';
import { Key } from 'ts-key-enum';
import { isDefined } from 'twenty-shared/utils';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useGlobalHotkeys } from '@/ui/utilities/hotkey/hooks/useGlobalHotkeys';

export const CloseSecondPaneShortcutEffect = () => {
  const pane = useContext(PaneContext);

  const closeSecondPane = () => {
    if (!isDefined(pane)) {
      return;
    }

    pane.closeSecondPane();
  };

  useGlobalHotkeys({
    keys: [Key.Escape],
    callback: closeSecondPane,
    containsModifier: false,
    dependencies: [pane],
    options: {
      enableOnFormTags: false,
      enableOnContentEditable: false,
    },
  });

  return null;
};
