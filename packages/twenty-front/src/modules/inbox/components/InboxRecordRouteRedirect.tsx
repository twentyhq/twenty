import { Navigate, useLocation } from 'react-router-dom';

import { getInboxPath } from '@/ai-chat/utils/getInboxPath';
import { type InboxRecordRouteObjectNames } from '@/ai-chat/types/InboxRecordRouteObjectNames';

type InboxRecordRouteRedirectProps = {
  threadId: string | null;
  inboxRecordRouteObjectNames: InboxRecordRouteObjectNames;
};

export const InboxRecordRouteRedirect = ({
  threadId,
  inboxRecordRouteObjectNames,
}: InboxRecordRouteRedirectProps) => {
  const location = useLocation();

  return (
    <Navigate
      to={{
        pathname: getInboxPath({ threadId, inboxRecordRouteObjectNames }),
        search: location.search,
        hash: location.hash,
      }}
      state={location.state}
      replace
    />
  );
};
