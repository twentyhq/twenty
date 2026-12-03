import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { RouteContextStoreCoreObjectNameEffect } from '@/context-store/components/RouteContextStoreCoreObjectNameEffect';
import { RouteContextStoreProviderEffect } from '@/context-store/components/RouteContextStoreProviderEffect';
import { getRouteContextStoreValues } from '@/context-store/utils/getRouteContextStoreValues';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { lastVisitedViewPerObjectMetadataItemState } from '@/navigation/states/lastVisitedViewPerObjectMetadataItemState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useAtomFamilyStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilyStateValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { matchRoutes, useLocation, useSearchParams } from 'react-router-dom';

export const RouteContextStoreProvider = () => {
  const location = useLocation();
  const routeObjects = useWorkspaceRouteObjects();
  const [searchParams] = useSearchParams();

  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const metadataStore = useAtomFamilyStateValue(metadataStoreState, 'views');
  const views = useAtomStateValue(viewsSelector);
  const lastVisitedViewPerObjectMetadataItem = useAtomStateValue(
    lastVisitedViewPerObjectMetadataItemState,
  );

  const {
    coreObjectName,
    shouldComputeContextStore,
    objectMetadataItem,
    viewId,
    isRecordIndexPage,
    isRecordShowPage,
    isStandalonePage,
    isSettingsPage,
  } = getRouteContextStoreValues({
    pathname: location.pathname,
    routeParams: matchRoutes(routeObjects, location)?.at(-1)?.params,
    viewIdFromQueryParams: searchParams.get('viewId'),
    objectMetadataItems,
    views,
    lastVisitedViewPerObjectMetadataItem,
    isViewsMetadataUpToDate: metadataStore.status === 'up-to-date',
  });

  // Set on every route: pages without a context store (e.g. /agents) must not keep a previous core object.
  return (
    <>
      <RouteContextStoreCoreObjectNameEffect coreObjectName={coreObjectName} />
      {shouldComputeContextStore && (
        <RouteContextStoreProviderEffect
          viewId={viewId}
          objectMetadataItem={objectMetadataItem}
          isRecordIndexPage={isRecordIndexPage}
          isRecordShowPage={isRecordShowPage}
          isStandalonePage={isStandalonePage}
          isSettingsPage={isSettingsPage}
        />
      )}
    </>
  );
};
