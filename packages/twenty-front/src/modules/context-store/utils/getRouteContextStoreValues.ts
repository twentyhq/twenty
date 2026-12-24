import { getNativePageKeyFromPathname } from '@/navigation-menu-item/display/native-page/utils/getNativePageKeyFromPathname';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type View } from '@/views/types/View';
import { computeObjectViewTargetIds } from '@/views/utils/computeObjectViewTargetIds';
import { isUsableLastVisitedView } from '@/views/utils/isUsableLastVisitedView';
import { type Params } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { ViewType } from '~/generated-metadata/graphql';
import { isMatchingPathname } from '~/utils/isMatchingPathname';
import { isSettingsPath } from '~/utils/isSettingsPath';

export const getRouteContextStoreValues = ({
  pathname,
  routePath,
  routeParams,
  viewIdFromQueryParams,
  isSingleViewInQueryParams,
  objectMetadataItems,
  views,
  lastVisitedViewPerObjectMetadataItem,
  isViewsMetadataUpToDate,
}: {
  pathname: string;
  routePath: string | undefined;
  routeParams: Params | undefined;
  viewIdFromQueryParams: string | null;
  isSingleViewInQueryParams: boolean;
  objectMetadataItems: EnrichedObjectMetadataItem[];
  views: Pick<View, 'id' | 'objectMetadataId' | 'key' | 'type' | 'position'>[];
  lastVisitedViewPerObjectMetadataItem: Record<string, string> | null;
  isViewsMetadataUpToDate: boolean;
}) => {
  const isCoreWorkflowIndexPage = isMatchingPathname(
    pathname,
    AppPath.WorkflowIndexPage,
  );
  const isRecordIndexPage =
    isCoreWorkflowIndexPage || routePath === AppPath.RecordIndexPage;
  const isCoreWorkflowShowPage = isMatchingPathname(
    pathname,
    AppPath.WorkflowCoreShowPage,
  );
  const isCoreWorkflowPage = isCoreWorkflowIndexPage || isCoreWorkflowShowPage;
  const isAiChatPage =
    isMatchingPathname(pathname, AppPath.AiChat) ||
    isMatchingPathname(pathname, AppPath.AiChatInbox);
  const isRecordShowPage =
    isCoreWorkflowShowPage ||
    isAiChatPage ||
    routePath === AppPath.RecordShowPage;
  const isStandalonePage = isMatchingPathname(pathname, AppPath.PageLayoutPage);
  const isCoreAgentPage =
    isMatchingPathname(pathname, AppPath.AgentIndexPage) ||
    isMatchingPathname(pathname, AppPath.AgentShowPage);
  const isSettingsPage = isSettingsPath(pathname);

  const objectNamePlural = routeParams?.objectNamePlural;
  const objectNameSingular = isAiChatPage
    ? StandardObjectNameSingular.InboxThread
    : routeParams?.objectNameSingular;

  const objectMetadataItem = objectMetadataItems.find(
    (objectMetadataItem) =>
      objectMetadataItem.namePlural === objectNamePlural ||
      objectMetadataItem.nameSingular === objectNameSingular,
  );

  const viewFromQueryParams = views.find(
    (view) =>
      view.id === viewIdFromQueryParams &&
      view.objectMetadataId === objectMetadataItem?.id,
  );

  const usableViewIdFromQueryParams =
    isDefined(viewFromQueryParams) &&
    viewFromQueryParams.type !== ViewType.FIELDS_WIDGET
      ? viewIdFromQueryParams
      : null;

  const lastVisitedViewObjectMetadataItem = objectMetadataItems.find(
    ({ isActive, isSystem, namePlural }) =>
      isActive && !isSystem && namePlural === objectMetadataItem?.namePlural,
  );

  const lastVisitedViewId = isDefined(lastVisitedViewObjectMetadataItem)
    ? lastVisitedViewPerObjectMetadataItem?.[
        lastVisitedViewObjectMetadataItem.id
      ]
    : undefined;

  const usableLastVisitedViewId = isUsableLastVisitedView({
    lastVisitedView: views.find((view) => view.id === lastVisitedViewId),
  })
    ? lastVisitedViewId
    : undefined;

  const { firstSelectableViewId, indexViewId } = computeObjectViewTargetIds({
    views,
    objectMetadataId: objectMetadataItem?.id,
  });

  const viewId =
    usableViewIdFromQueryParams ??
    usableLastVisitedViewId ??
    firstSelectableViewId ??
    indexViewId;

  return {
    nativePageKey: getNativePageKeyFromPathname(pathname),
    shouldComputeContextStore:
      (isRecordIndexPage ||
        isRecordShowPage ||
        isStandalonePage ||
        isSettingsPage ||
        isCoreAgentPage) &&
      isViewsMetadataUpToDate,
    objectMetadataItem,
    viewId: isCoreWorkflowPage || isAiChatPage ? undefined : viewId,
    isSingleView:
      isSingleViewInQueryParams && isDefined(usableViewIdFromQueryParams),
    isRecordIndexPage,
    isRecordShowPage,
    isStandalonePage,
    isSettingsPage,
  };
};
