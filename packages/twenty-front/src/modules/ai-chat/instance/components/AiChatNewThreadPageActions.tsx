import { useLingui } from '@lingui/react/macro';
import { Link } from 'react-router-dom';
import { IconButton } from 'twenty-ui/components/input';
import { IconHome } from 'twenty-ui/icon';

import { AiChatCloseButton } from '@/ai-chat/components/AiChatCloseButton';
import { useDefaultHomePagePath } from '@/navigation/hooks/useDefaultHomePagePath';
import { SidePanelToggleButton } from '@/side-panel/components/SidePanelToggleButton';

export const AiChatNewThreadPageActions = () => {
  const { t } = useLingui();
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
      <AiChatCloseButton />
      <SidePanelToggleButton />
    </>
  );
};
