import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { createPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconMaximize, IconX } from 'twenty-ui/icon';
import { formatShortcut } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { type PaneContextValue } from '@/pane-page/types/PaneContextValue';
import { isOutsideFocusedPane } from '@/pane-page/utils/isOutsideFocusedPane';
import { PageFocusId } from '@/types/PageFocusId';
import { useHotkeysOnFocusedElement } from '@/ui/utilities/hotkey/hooks/useHotkeysOnFocusedElement';

const StyledButtons = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
`;

type OpenInFullPageShortcutEffectProps = {
  pane: PaneContextValue;
  openInFullPage: () => void;
};

const OpenInFullPageShortcutEffect = ({
  pane,
  openInFullPage,
}: OpenInFullPageShortcutEffectProps) => {
  useHotkeysOnFocusedElement({
    keys: ['ctrl+Enter,meta+Enter'],
    callback: openInFullPage,
    focusId: PageFocusId.RecordShowPage,
    dependencies: [openInFullPage],
    options: {
      // Fields and composers being edited keep cmd+enter for themselves
      enableOnFormTags: false,
      enableOnContentEditable: false,
      ignoreEventWhen: () => isOutsideFocusedPane(pane),
    },
  });

  return null;
};

export const SecondPaneHeaderButtons = () => {
  const { t } = useLingui();
  const pane = useContext(PaneContext);

  if (pane?.panePosition !== 'second') {
    return null;
  }

  const closeSplitViewLabel = t`Close split view`;
  const openInFullPageLabel = t`Open in full page`;

  const openInFullPage = () => {
    const location = pane.getLocation();

    if (isDefined(location)) {
      pane.openOutsideSplitView(createPath(location));
    }
  };

  const openInFullPageTooltip = `${openInFullPageLabel} | ${formatShortcut({ shortcut: ['Mod', 'Enter'] })}`;

  return (
    <StyledButtons>
      <OpenInFullPageShortcutEffect
        pane={pane}
        openInFullPage={openInFullPage}
      />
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
