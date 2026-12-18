import { useLingui } from '@lingui/react/macro';
import { useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';
import { IconX } from 'twenty-ui/icon';
import { IconButton } from 'twenty-ui/components/input';

import { useReturnFromExpandedAiChat } from '@/ai-chat/hooks/useReturnFromExpandedAiChat';
import { StandardObjectNamePlural } from '@/object-metadata/types/StandardObjectNamePlural';
import { isInboxPath } from '~/utils/isInboxPath';

export const AiChatCloseButton = () => {
  const { pathname } = useLocation();
  const { t } = useLingui();
  const returnFromExpandedAiChat = useReturnFromExpandedAiChat({
    reopenSidePanel: false,
    destinationPath: isInboxPath(pathname)
      ? getAppPath(AppPath.RecordIndexPage, {
          objectNamePlural: StandardObjectNamePlural.InboxThread,
        })
      : undefined,
  });

  return (
    <IconButton
      size="sm"
      variant="outline"
      onClick={returnFromExpandedAiChat}
      aria-label={t`Close`}
    >
      <IconX />
    </IconButton>
  );
};
