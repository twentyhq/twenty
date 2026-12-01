import { useLocation } from 'react-router-dom';

import { inboxRecordRouteObjectNamesSelector } from '@/ai-chat/states/selectors/inboxRecordRouteObjectNamesSelector';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { inboxChannelIdOnScreenFamilySelector } from '@/inbox/states/selectors/inboxChannelIdOnScreenFamilySelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { isInboxPath } from '~/utils/isInboxPath';

export const useInboxChannelIdOnScreen = () => {
  const { pathname } = useLocation();
  const inboxRecordRouteObjectNames = useAtomStateValue(
    inboxRecordRouteObjectNamesSelector,
  );
  const contextStoreInstanceId = useContextStoreInstanceId();
  const inboxChannelIdOnScreen = useAtomFamilySelectorValue(
    inboxChannelIdOnScreenFamilySelector,
    contextStoreInstanceId,
  );

  return {
    isInboxOnScreen: isInboxPath({ pathname, inboxRecordRouteObjectNames }),
    channelIdOnScreen: inboxChannelIdOnScreen,
  };
};
