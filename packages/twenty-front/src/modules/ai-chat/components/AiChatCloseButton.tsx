import { useLingui } from '@lingui/react/macro';
import { useLocation } from 'react-router-dom';
import { IconX } from 'twenty-ui/icon';
import { IconButton } from 'twenty-ui/components/input';

import { useReturnFromExpandedAiChat } from '@/ai-chat/hooks/useReturnFromExpandedAiChat';
import { AI_CHAT_INBOX_INDEX_PATH } from '@/ai-chat/constants/AiChatInboxIndexPath';
import { isInboxPath } from '~/utils/isInboxPath';

export const AiChatCloseButton = () => {
  const { pathname } = useLocation();
  const { t } = useLingui();
  const returnFromExpandedAiChat = useReturnFromExpandedAiChat({
    reopenSidePanel: false,
    destinationPath: isInboxPath(pathname)
      ? AI_CHAT_INBOX_INDEX_PATH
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
