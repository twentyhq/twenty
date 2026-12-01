import { useLocation } from 'react-router-dom';

import { inboxRecordRouteObjectNamesSelector } from '@/ai-chat/states/selectors/inboxRecordRouteObjectNamesSelector';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { inboxChannelIdOnScreenFamilySelector } from '@/inbox/states/selectors/inboxChannelIdOnScreenFamilySelector';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isInboxPath } from '~/utils/isInboxPath';

export const useInboxChannelIdOnScreen = () => {
  const { pathname } = useLocation();
  const inboxRecordRouteObjectNames = useAtomStateValue(
    inboxRecordRouteObjectNamesSelector,
  );
  const contextStoreInstanceId = useContextStoreInstanceId();
  const workspaceSurface = useWorkspaceSurface();
  const inboxChannelIdOnScreen = useAtomFamilySelectorValue(
    inboxChannelIdOnScreenFamilySelector,
    {
      contextStoreInstanceId,
      surfaceContextStoreInstanceId: workspaceSurface.instanceId,
    },
  );

  return {
    isInboxOnScreen: isInboxPath({ pathname, inboxRecordRouteObjectNames }),
    channelIdOnScreen: inboxChannelIdOnScreen,
  };
};
