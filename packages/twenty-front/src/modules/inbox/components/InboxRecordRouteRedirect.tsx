import { Navigate, useLocation } from 'react-router-dom';

import { getInboxPath } from '@/ai-chat/utils/getInboxPath';

type InboxRecordRouteRedirectProps = {
  threadId: string | null;
};

export const InboxRecordRouteRedirect = ({
  threadId,
}: InboxRecordRouteRedirectProps) => {
  const location = useLocation();

  return (
    <Navigate
      to={{
        pathname: getInboxPath({ threadId, shouldUseInboxRecordRoutes: true }),
        search: location.search,
        hash: location.hash,
      }}
      state={location.state}
      replace
    />
  );
};
