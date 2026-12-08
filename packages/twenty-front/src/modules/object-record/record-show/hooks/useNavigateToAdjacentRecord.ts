import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { type OnDestinationPageInitialization } from '@/app/types/OnDestinationPageInitialization';
import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { useNavigateApp } from '~/hooks/useNavigateApp';

export const useNavigateToAdjacentRecord = ({
  objectNameSingular,
}: {
  objectNameSingular: string;
}) => {
  const store = useStore();
  const navigateApp = useNavigateApp();
  const pane = useContext(PaneContext);
  const contextStoreInstanceId = useContextStoreInstanceId();
  const location = useLocation();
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
    const sourceLocation = pane?.getLocation() ?? location;
    const viewId = new URLSearchParams(sourceLocation.search).get('viewId');
    const pathParams = { objectNameSingular, objectRecordId: adjacentRecordId };
    const queryParams = {
      viewId: isNonEmptyString(viewId) ? viewId : undefined,
    };
    const onDestinationPageInitialization: OnDestinationPageInitialization = (
      destinationPageId,
    ) =>
      store.set(
        contextStoreRecordShowParentViewComponentState.atomFamily({
          instanceId: destinationPageId,
        }),
        parentView,
      );

    if (isDefined(pane)) {
      pane.openInSamePane({
        to: `${getAppPath(AppPath.RecordShowPage, pathParams, queryParams)}${sourceLocation.hash}`,
        options: { onDestinationPageInitialization },
      });

      return;
    }

    navigateApp(AppPath.RecordShowPage, pathParams, queryParams, {
      replace: isRoutedSidePanel,
      hash: sourceLocation.hash,
      onDestinationPageInitialization,
    });
  };
};
