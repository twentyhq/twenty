import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useStore } from 'jotai';
import { useContext } from 'react';
import { IconButton } from 'twenty-ui/components/input';
import { IconMaximize, IconX } from 'twenty-ui/icon';
import { formatShortcut } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useOpenPaneInFullPage } from '@/pane-page/hooks/useOpenPaneInFullPage';
import { isSidePanelOpenedState } from '@/side-panel/states/isSidePanelOpenedState';
import { useGlobalHotkeys } from '@/ui/utilities/hotkey/hooks/useGlobalHotkeys';

const StyledButtons = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
`;

const OpenInFullPageShortcutEffect = () => {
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

export const SecondPaneHeaderButtons = () => {
  const { t } = useLingui();
  const pane = useContext(PaneContext);
  const openInFullPage = useOpenPaneInFullPage();

  if (pane?.panePosition !== 'second') {
    return null;
  }

  const closeSplitViewLabel = t`Close split view`;
  const openInFullPageLabel = t`Open in full page`;

  const openInFullPageTooltip = `${openInFullPageLabel} | ${formatShortcut({ shortcut: ['Mod', 'Enter'] })}`;

  return (
    <StyledButtons>
      <OpenInFullPageShortcutEffect />
      <IconButton
        size="sm"
        variant="ghost"
        tooltip={closeSplitViewLabel}
        onClick={pane.closeSecondPane}
        aria-label={closeSplitViewLabel}
      >
        <IconX />
      </IconButton>
      <IconButton
        size="sm"
        variant="ghost"
        tooltip={openInFullPageTooltip}
        onClick={openInFullPage}
        aria-label={openInFullPageLabel}
      >
        <IconMaximize />
      </IconButton>
    </StyledButtons>
  );
};
