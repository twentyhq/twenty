import { atom, useAtomValue } from 'jotai';
import { useMemo } from 'react';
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
  const channelFieldMetadataId = objectMetadataItem.fields.find(
    (field) => field.name === 'channelId',
  )?.id;

  const viewScopeAtom = useMemo(
    () =>
      atom((get) => {
        if (!isDefined(channelFieldMetadataId)) {
          return;
        }

        return getInboxViewScope({
          views: get(
            viewsFromObjectMetadataItemFamilySelector.selectorFamily({
              objectMetadataItemId: objectMetadataItem.id,
            }),
          ),
          channels: get(aiChatChannelsState.atom),
          viewId,
          channelFieldMetadataId,
        });
      }),
    [channelFieldMetadataId, objectMetadataItem.id, viewId],
  );
  const scope = useAtomValue(viewScopeAtom);

  if (!isInboxEnabled || !canSyncInbox || !isDefined(scope)) {
    return <WorkspaceRouteUnavailable />;
  }

  if (!isDefined(viewId)) {
    const params = new URLSearchParams(searchParams);
    params.set('viewId', scope.currentView.id);

    return <Navigate replace to={{ search: params.toString() }} />;
  }

  if (
    viewId !== contextStoreCurrentViewId ||
    (isDefined(scope.lockedFilter) && !isDefined(scope.channel))
  ) {
    return <RecordIndexSkeletonLoader />;
  }

  return (
    <RecordIndexContainerGater
      key={scope.lockedFilter?.id}
      viewScopeAtom={viewScopeAtom}
      scopeFilter={
        isDefined(scope.channel)
          ? { channelId: { in: [scope.channel.id] } }
          : undefined
      }
    />
  );
};
