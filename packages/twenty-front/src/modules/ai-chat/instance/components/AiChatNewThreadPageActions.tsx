import { useLingui } from '@lingui/react/macro';
import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { IconButton } from 'twenty-ui/components/input';
import { IconHome } from 'twenty-ui/icon';

import { AiChatCloseButton } from '@/ai-chat/components/AiChatCloseButton';
import { useDefaultHomePagePath } from '@/navigation/hooks/useDefaultHomePagePath';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';

export const AiChatNewThreadPageActions = () => {
  const { t } = useLingui();
  const { defaultHomePagePath } = useDefaultHomePagePath();
  const isInSecondPane = useContext(PaneContext)?.panePosition === 'second';

  return (
    <>
      {!isInSecondPane && (
        <>
          <IconButton
            size="sm"
            variant="outline"
            aria-label={t`Home`}
            nativeButton={false}
            render={<Link to={defaultHomePagePath} />}
          >
            <IconHome />
          </IconButton>
          <AiChatCloseButton />
        </>
      )}
      <SidePanelToggleButton />
    </>
  );
};
