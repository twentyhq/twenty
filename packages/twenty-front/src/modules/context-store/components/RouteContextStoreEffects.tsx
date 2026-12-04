import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { RouteContextStoreCoreObjectNameEffect } from '@/context-store/components/RouteContextStoreCoreObjectNameEffect';
import { RouteContextStoreValuesEffect } from '@/context-store/components/RouteContextStoreValuesEffect';
import { getRouteContextStoreValues } from '@/context-store/utils/getRouteContextStoreValues';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { lastVisitedViewPerObjectMetadataItemState } from '@/navigation/states/lastVisitedViewPerObjectMetadataItemState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { ObjectViewsLoadEffect } from '@/views/components/ObjectViewsLoadEffect';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { matchRoutes, useLocation, useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

export const RouteContextStoreEffects = () => {
  const location = useLocation();
  const routeObjects = useWorkspaceRouteObjects();
  const [searchParams] = useSearchParams();

  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const areViewsUpToDate = useAtomFamilySelectorValue(
    isMetadataStoreEntityUpToDateFamilySelector,
    'views',
  );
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
    isViewsMetadataUpToDate: areViewsUpToDate,
  });

  // Set on every route: pages without a context store (e.g. /agents) must not keep a previous core object.
  return (
    <>
      <RouteContextStoreCoreObjectNameEffect coreObjectName={coreObjectName} />
      {isDefined(objectMetadataItem) && (
        <ObjectViewsLoadEffect objectMetadataId={objectMetadataItem.id} />
      )}
      {shouldComputeContextStore && (
        <RouteContextStoreValuesEffect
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
