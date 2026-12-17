import { isNull, isUndefined } from '@sniptt/guards';
import { Navigate, useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { aiChatChannelsState } from '@/ai-chat/threads/states/aiChatChannelsState';
import { useContextStoreObjectMetadataItemOrThrow } from '@/context-store/hooks/useContextStoreObjectMetadataItemOrThrow';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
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
  const canSyncInbox = useCanSyncInbox();
  const isInboxEnabled = useIsFeatureEnabled(
    FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED,
  );
  const aiChatChannels = useAtomStateValue(aiChatChannelsState);
  const views = useAtomFamilySelectorValue(
    viewsFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );
  const scope = getInboxViewScope({
    views,
    viewId,
    channels: aiChatChannels,
    channelFieldMetadataId: objectMetadataItem.fields.find(
      (field) => field.name === 'channelId',
    )?.id,
  });

  if (!isInboxEnabled || !canSyncInbox || isUndefined(scope)) {
    return <WorkspaceRouteUnavailable />;
  }

  if (isNull(scope)) {
    return <RecordIndexSkeletonLoader />;
  }

  if (!isDefined(viewId)) {
    const params = new URLSearchParams(searchParams);
    params.set('viewId', scope.currentView.id);

    return <Navigate replace to={{ search: params.toString() }} />;
  }

  if (viewId !== contextStoreCurrentViewId) {
    return <RecordIndexSkeletonLoader />;
  }

  return <RecordIndexContainerGater viewPickerViews={scope.views} />;
};
