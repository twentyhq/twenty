import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useLocation, useSearchParams } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useNavigateToAdjacentRecord = ({
  objectNameSingular,
}: {
  objectNameSingular: string;
}) => {
  const store = useStore();
  const navigateApp = useNavigateApp();
  const contextStoreInstanceId = useContextStoreInstanceId();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const workspaceSurface = useWorkspaceSurface();
  const isRoutedSidePanel =
    workspaceSurface.type === 'side-panel' &&
    workspaceSurface.ownsRouteLocation;

  return (adjacentRecordId: string | undefined) => {
    if (!isDefined(adjacentRecordId)) {
      return;
    }

    const parentView = store.get(
      contextStoreRecordShowParentViewComponentState.atomFamily({
        instanceId: contextStoreInstanceId,
      }),
    );
    const viewId = searchParams.get('viewId');

    navigateApp(
      AppPath.RecordShowPage,
      { objectNameSingular, objectRecordId: adjacentRecordId },
      { viewId: isNonEmptyString(viewId) ? viewId : undefined },
      {
        replace: isRoutedSidePanel,
        hash: location.hash,
        onDestinationPageInitialization: (destinationPageId) =>
          store.set(
            contextStoreRecordShowParentViewComponentState.atomFamily({
              instanceId: destinationPageId,
            }),
            parentView,
          ),
      },
    );
  };
};
