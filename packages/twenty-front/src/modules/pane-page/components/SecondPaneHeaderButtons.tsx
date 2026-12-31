import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconMaximize, IconX } from 'twenty-ui/icon';
import { formatShortcut } from 'twenty-ui/primitives/typography';
import { themeCssVariables } from 'twenty-ui/theme';

import { PaneContext } from '@/pane-page/contexts/PaneContext';

const StyledButtons = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  gap: ${themeCssVariables.spacing[1]};
`;

export const SecondPaneHeaderButtons = () => {
  const { t } = useLingui();
  const pane = useContext(PaneContext);

  if (!isDefined(pane)) {
    return null;
  }

  const closeSplitViewLabel = t`Close split view`;
  const openInFullPageLabel = t`Open in full page`;

  const closeSplitViewTooltip = `${closeSplitViewLabel} | ${formatShortcut({ shortcut: ['esc'] })}`;
  const openInFullPageTooltip = `${openInFullPageLabel} | ${formatShortcut({ shortcut: ['Mod', 'Enter'] })}`;

  return (
    <StyledButtons>
      <IconButton
        size="sm"
        variant="ghost"
        tooltip={closeSplitViewTooltip}
        onClick={pane.closeSecondPane}
        aria-label={closeSplitViewLabel}
      >
        <IconX />
      </IconButton>
      <IconButton
        size="sm"
        variant="ghost"
        tooltip={openInFullPageTooltip}
        onClick={pane.openInFullPage}
        aria-label={openInFullPageLabel}
      >
        <IconMaximize />
      </IconButton>
    </StyledButtons>
  );
};
