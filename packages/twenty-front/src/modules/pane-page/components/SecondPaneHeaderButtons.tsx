import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { createPath } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconMaximize, IconX } from 'twenty-ui/icon';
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

  return (
    <StyledButtons>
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
        tooltip={openInFullPageLabel}
        onClick={openInFullPage}
        aria-label={openInFullPageLabel}
      >
        <IconMaximize />
      </IconButton>
    </StyledButtons>
  );
};
