import { Navigate, useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useCanSyncInbox } from '@/inbox/hooks/useCanSyncInbox';
import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { RecordIndexContainerGater } from '@/object-record/record-index/components/RecordIndexContainerGater';
import { RecordIndexSkeletonLoader } from '@/object-record/record-index/components/RecordIndexSkeletonLoader';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const InboxRecordIndex = () => {
  const { search, hash, state } = useLocation();
  const searchParams = new URLSearchParams(search);
  const viewId = searchParams.get('viewId');
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );
  const canSyncInbox = useCanSyncInbox();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const scope = useAtomFamilySelectorValue(inboxViewScopeFamilySelector, {
    viewId,
  });
  const aiChatChannels = useAtomStateValue(aiChatChannelsState);

  if (!isInboxEnabled || !canSyncInbox || !isDefined(scope)) {
    return <WorkspaceRouteUnavailable />;
  }

  if (!isDefined(viewId)) {
    searchParams.set('viewId', scope.currentView.id);

    return (
      <Navigate
        replace
        state={state}
        to={{ search: searchParams.toString(), hash }}
      />
    );
  }

  if (
    contextStoreCurrentViewId !== viewId ||
    (isDefined(scope.channelId) && !isDefined(aiChatChannels))
  ) {
    return <RecordIndexSkeletonLoader />;
  }

  return <RecordIndexContainerGater />;
};
