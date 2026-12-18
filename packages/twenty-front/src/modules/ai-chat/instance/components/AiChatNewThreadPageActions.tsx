import { useLingui } from '@lingui/react/macro';
import { Link, useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { IconHome } from 'twenty-ui/icon';

import { AiChatCloseButton } from '@/ai-chat/components/AiChatCloseButton';
import { getInboxListLocationFromHistoryState } from '@/ai-chat/utils/getInboxListLocationFromHistoryState';
import { useDefaultHomePagePath } from '@/navigation/hooks/useDefaultHomePagePath';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';
import { isInboxPath } from '~/utils/isInboxPath';

export const AiChatNewThreadPageActions = () => {
  const { t } = useLingui();
  const { pathname, state } = useLocation();
  const { defaultHomePagePath } = useDefaultHomePagePath();

  return (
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
      <AiChatCloseButton
        destinationPath={
          isInboxPath(pathname)
            ? (getInboxListLocationFromHistoryState(state) ??
              getAppPath(AppPath.AiChatInbox, { threadId: null }))
            : undefined
        }
      />
      <SidePanelToggleButton />
    </>
  );
};
