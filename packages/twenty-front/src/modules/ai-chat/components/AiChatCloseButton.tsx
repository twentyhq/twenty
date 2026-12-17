import { useLingui } from '@lingui/react/macro';
import { useLocation } from 'react-router-dom';
import { IconX } from 'twenty-ui/icon';
import { IconButton } from 'twenty-ui/components/input';

import { useReturnFromExpandedAiChat } from '@/ai-chat/hooks/useReturnFromExpandedAiChat';
import { INBOX_RECORD_INDEX_PATH } from '@/app/routing/constants/InboxRecordIndexPath';
import { isInboxPath } from '~/utils/isInboxPath';

export const AiChatCloseButton = () => {
  const { pathname, search } = useLocation();
  const { t } = useLingui();
  const returnFromExpandedAiChat = useReturnFromExpandedAiChat({
    reopenSidePanel: false,
    destinationPath: isInboxPath(pathname)
      ? INBOX_RECORD_INDEX_PATH + search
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
