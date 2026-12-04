import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { useIsMobile } from 'twenty-ui/utilities';

import { ChatCloseButton } from '@/ai-chat/components/ChatCloseButton';
import { ChatNewThreadPageActions } from '@/ai-chat/instance/components/ChatNewThreadPageActions';
import { PageCardHeader } from '@/ui/layout/page/components/PageCardHeader';

type AiChatNewThreadPageHeaderProps = {
  icon: ReactNode;
  actionButton?: ReactNode;
};

export const ChatNewThreadPageHeader = ({
  icon,
  actionButton,
}: AiChatNewThreadPageHeaderProps) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();

  return (
    <PageCardHeader
      icon={icon}
      title={t`New chat`}
      actionButton={
        actionButton ??
        (isMobile ? <ChatCloseButton /> : <ChatNewThreadPageActions />)
      }
    />
  );
};
