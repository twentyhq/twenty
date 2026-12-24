import { contextStoreCurrentNativePageKeyComponentState } from '@/context-store/states/contextStoreCurrentNativePageKeyComponentState';
import { contextStoreCurrentObjectMetadataItemIdComponentState } from '@/context-store/states/contextStoreCurrentObjectMetadataItemIdComponentState';
import { contextStoreCurrentPageTypeComponentState } from '@/context-store/states/contextStoreCurrentPageTypeComponentState';
import { contextStoreCurrentViewIdComponentState } from '@/context-store/states/contextStoreCurrentViewIdComponentState';
import { contextStoreCurrentViewTypeComponentState } from '@/context-store/states/contextStoreCurrentViewTypeComponentState';
import { contextStoreIsSingleViewComponentState } from '@/context-store/states/contextStoreIsSingleViewComponentState';
import { getPageType } from '@/context-store/utils/getPageType';
import { getRouteContextStoreValues } from '@/context-store/utils/getRouteContextStoreValues';
import { getViewType } from '@/context-store/utils/getViewType';
import { isMetadataStoreEntityUpToDateFamilySelector } from '@/metadata-store/states/isMetadataStoreEntityUpToDateFamilySelector';
import { lastVisitedViewPerObjectMetadataItemState } from '@/navigation/states/lastVisitedViewPerObjectMetadataItemState';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { SINGLE_VIEW_SEARCH_PARAMETER } from '@/views/single-view/constants/SingleViewSearchParameter';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { type useStore } from 'jotai';
import { type Location, type Params } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

export const setRouteContextStoreValues = ({
  store,
  contextStoreInstanceId,
  location: { pathname, search },
  routePath,
  routeParams,
}: {
  store: ReturnType<typeof useStore>;
  contextStoreInstanceId: string;
  location: Pick<Location, 'pathname' | 'search'>;
  routePath: string | undefined;
  routeParams: Params | undefined;
}) => {
  const searchParams = new URLSearchParams(search);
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
    pathname,
    routePath,
    routeParams,
    viewIdFromQueryParams: searchParams.get('viewId'),
    isSingleViewInQueryParams:
      searchParams.get(SINGLE_VIEW_SEARCH_PARAMETER) === 'true',
    objectMetadataItems: store.get(objectMetadataItemsSelector.atom),
    views: store.get(viewsSelector.atom),
    lastVisitedViewPerObjectMetadataItem: store.get(
      lastVisitedViewPerObjectMetadataItemState.atom,
    ),
    isViewsMetadataUpToDate: store.get(
      isMetadataStoreEntityUpToDateFamilySelector.selectorFamily('views'),
    ),
  });

  store.set(
    contextStoreCurrentNativePageKeyComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
    nativePageKey,
  );

  if (!shouldComputeContextStore) {
    return;
  }

  store.set(
    contextStoreCurrentObjectMetadataItemIdComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
    objectMetadataItem?.id,
  );

  store.set(
    contextStoreCurrentViewIdComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
    isSettingsPage ? undefined : viewId,
  );

  store.set(
    contextStoreIsSingleViewComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
    isSingleView,
  );

  store.set(
    contextStoreCurrentViewTypeComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
    getViewType({
      isRecordIndexPage,
      view: isDefined(viewId)
        ? store.get(viewFromViewIdFamilySelector.selectorFamily({ viewId }))
        : undefined,
    }),
  );

  store.set(
    contextStoreCurrentPageTypeComponentState.atomFamily({
      instanceId: contextStoreInstanceId,
    }),
    getPageType({
      isSettingsPage,
      isRecordShowPage,
      isRecordIndexPage,
      isStandalonePage,
    }),
  );
};
