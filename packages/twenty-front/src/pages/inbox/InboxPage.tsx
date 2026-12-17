import { Navigate } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { AiChatNewThreadPageContent } from '@/ai-chat/instance/components/AiChatNewThreadPageContent';
import { useInboxPageRoute } from '@/inbox/hooks/useInboxPageRoute';
import { SecondPaneCloseButton } from '@/pane-page/components/SecondPaneCloseButton';

export const InboxPage = () => {
  const { redirectTo, state, isInSplitView } = useInboxPageRoute();

  if (isDefined(redirectTo)) {
    return <Navigate replace state={state} to={redirectTo} />;
  }

  return (
    <AiChatNewThreadPageContent
      showInformationBanner={!isInSplitView}
      headerActions={isInSplitView ? <SecondPaneCloseButton /> : undefined}
    />
  );
};
