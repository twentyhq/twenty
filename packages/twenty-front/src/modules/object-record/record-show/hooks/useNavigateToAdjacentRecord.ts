import { isNonEmptyString } from '@sniptt/guards';
import { useStore } from 'jotai';
import { useContext } from 'react';
import { useLocation } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { useContextStoreInstanceId } from '@/context-store/hooks/useContextStoreInstanceId';
import { contextStoreRecordShowParentViewComponentState } from '@/context-store/states/contextStoreRecordShowParentViewComponentState';
import { buildRecordShowParentViewInitialization } from '@/context-store/utils/buildRecordShowParentViewInitialization';
import { PaneContext } from '@/pane-page/contexts/PaneContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';
import { SINGLE_VIEW_SEARCH_PARAMETER } from '@/views/single-view/constants/SingleViewSearchParameter';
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
    const searchParams = new URLSearchParams(sourceLocation.search);
    const viewId = searchParams.get('viewId');
    const pathParams = { objectNameSingular, objectRecordId: adjacentRecordId };
    const queryParams = {
      viewId: isNonEmptyString(viewId) ? viewId : undefined,
      [SINGLE_VIEW_SEARCH_PARAMETER]:
        searchParams.get(SINGLE_VIEW_SEARCH_PARAMETER) ?? undefined,
    };
    const onDestinationPageInitialization =
      buildRecordShowParentViewInitialization({ store, parentView });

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
