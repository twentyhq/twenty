import { Navigate, useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { InboxViewContext } from '@/inbox/contexts/InboxViewContext';
import { useCanSyncInbox } from '@/inbox/hooks/useCanSyncInbox';
import { getInboxViewScope } from '@/inbox/utils/getInboxViewScope';
import { RecordIndexContainerGater } from '@/object-record/record-index/components/RecordIndexContainerGater';
import { RecordIndexSkeletonLoader } from '@/object-record/record-index/components/RecordIndexSkeletonLoader';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/viewsFromObjectMetadataItemFamilySelector';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const InboxRecordIndex = () => {
  const [searchParams] = useSearchParams();
  const viewId = searchParams.get('viewId');
  const contextStoreCurrentViewId = useAtomComponentStateValue(
    contextStoreCurrentViewIdComponentState,
  );
  const { objectMetadataItem } = useContextStoreObjectMetadataItemOrThrow();
  const views = useAtomFamilySelectorValue(
    viewsFromObjectMetadataItemFamilySelector,
    {
      objectMetadataItemId: objectMetadataItem.id,
    },
  );
  const aiChatChannels = useAtomStateValue(aiChatChannelsState);
  const canSyncInbox = useCanSyncInbox();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const channelField = objectMetadataItem.fields.find(
    (field) => field.name === 'channelId',
  );

  if (!isInboxEnabled || !canSyncInbox || !isDefined(channelField)) {
    return <WorkspaceRouteUnavailable />;
  }

  const scope = getInboxViewScope({
    views,
    viewId,
    channels: aiChatChannels,
    channelFieldMetadataId: channelField.id,
  });

  if (!isDefined(scope)) {
    return <WorkspaceRouteUnavailable />;
  }

  if (!isDefined(viewId)) {
    const params = new URLSearchParams(searchParams);
    params.set('viewId', scope.currentView.id);

    return <Navigate replace to={{ search: params.toString() }} />;
  }

  if (
    viewId !== contextStoreCurrentViewId ||
    (isDefined(scope.channelFilter) && !isDefined(aiChatChannels))
  ) {
    return <RecordIndexSkeletonLoader />;
  }

  return (
    <InboxViewContext.Provider value={scope}>
      <RecordIndexContainerGater key={scope.channelFilter?.id} />
    </InboxViewContext.Provider>
  );
};
