import { isNull, isUndefined } from '@sniptt/guards';
import { Navigate, useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { useCanSyncInbox } from '@/inbox/hooks/useCanSyncInbox';
import { inboxViewScopeFamilySelector } from '@/inbox/states/selectors/inboxViewScopeFamilySelector';
import { RecordIndexContainerGater } from '@/object-record/record-index/components/RecordIndexContainerGater';
import { RecordIndexSkeletonLoader } from '@/object-record/record-index/components/RecordIndexSkeletonLoader';
import { WorkspaceRouteUnavailable } from '@/ui/layout/page/components/WorkspaceRouteUnavailable';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useIsFeatureEnabled } from '@/workspace/hooks/useIsFeatureEnabled';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

export const InboxRecordIndex = () => {
  const [searchParams] = useSearchParams();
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

  return <RecordIndexContainerGater />;
};
