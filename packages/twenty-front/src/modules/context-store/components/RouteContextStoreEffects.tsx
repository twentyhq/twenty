import { useWorkspaceRouteObjects } from '@/app/routing/components/WorkspaceRouteObjectsProvider';
import { RouteContextStoreNativePageKeyEffect } from '@/context-store/components/RouteContextStoreNativePageKeyEffect';
import { RouteContextStoreValuesEffect } from '@/context-store/components/RouteContextStoreValuesEffect';
import { getRouteContextStoreValues } from '@/context-store/utils/getRouteContextStoreValues';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { lastVisitedViewPerObjectMetadataItemState } from '@/navigation/states/lastVisitedViewPerObjectMetadataItemState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { SINGLE_VIEW_SEARCH_PARAMETER } from '@/views/single-view/constants/SingleViewSearchParameter';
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
  const routeMatch = matchRoutes(routeObjects, location)?.at(-1);

  const {
    nativePageKey,
    shouldComputeContextStore,
    objectMetadataItem,
    viewId,
    isSingleView,
    isRecordIndexPage,
    isRecordShowPage,
    isStandalonePage,
    isSettingsPage,
  } = getRouteContextStoreValues({
    pathname: location.pathname,
    routePath: routeMatch?.route.path,
    routeParams: routeMatch?.params,
    viewIdFromQueryParams: searchParams.get('viewId'),
    isSingleViewInQueryParams:
      searchParams.get(SINGLE_VIEW_SEARCH_PARAMETER) === 'true',
    objectMetadataItems,
    views,
    lastVisitedViewPerObjectMetadataItem,
    isViewsMetadataUpToDate: areViewsUpToDate,
  });

  // Set on every route: pages without a native page must not keep the previous one.
  return (
    <>
      <RouteContextStoreNativePageKeyEffect nativePageKey={nativePageKey} />
      {isDefined(objectMetadataItem) && (
        <ObjectViewsLoadEffect objectMetadataId={objectMetadataItem.id} />
      )}
      {shouldComputeContextStore && (
        <RouteContextStoreValuesEffect
          viewId={viewId}
          isSingleView={isSingleView}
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
