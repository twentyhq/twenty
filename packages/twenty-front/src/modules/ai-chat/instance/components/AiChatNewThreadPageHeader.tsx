import { useLingui } from '@lingui/react/macro';
import { useIsMobile } from 'twenty-ui/utilities';

import { AiChatCloseButton } from '@/ai-chat/components/AiChatCloseButton';
import { AiChatNewThreadPageActions } from '@/ai-chat/instance/components/AiChatNewThreadPageActions';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';

export const AiChatNewThreadPageHeader = () => {
  const { t } = useLingui();
  const isMobile = useIsMobile();

  return (
    <PageCardHeader
      title={t`New chat`}
      actionButton={
        isMobile ? <AiChatCloseButton /> : <AiChatNewThreadPageActions />
      }
    />
  );
};
