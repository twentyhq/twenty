import { parseSplitViewPagesFromWorkspacePathname } from '@/app/routing/split-view/utils/parseSplitViewPagesFromWorkspacePathname';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type View } from '@/views/types/View';
import { computeObjectViewTargetIds } from '@/views/utils/computeObjectViewTargetIds';
import { isUsableLastVisitedView } from '@/views/utils/isUsableLastVisitedView';
import { type Params } from 'react-router-dom';
import {
  AppPath,
  type CommandMenuCoreObjectName,
  StandardObjectNameSingular,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { ViewType } from '~/generated-metadata/graphql';
import { isMatchingPathname } from '~/utils/isMatchingPathname';
import { isSettingsPath } from '~/utils/isSettingsPath';

export const getRouteContextStoreValues = <
  TObjectMetadataItem extends Pick<
    EnrichedObjectMetadataItem,
    'id' | 'namePlural' | 'nameSingular' | 'isActive' | 'isSystem'
  >,
>({
  pathname,
  routeParams,
  viewIdFromQueryParams,
  objectMetadataItems,
  views,
  lastVisitedViewPerObjectMetadataItem,
  isViewsMetadataUpToDate,
}: {
  pathname: string;
  routeParams: Params | undefined;
  viewIdFromQueryParams: string | null;
  objectMetadataItems: TObjectMetadataItem[];
  views: Pick<View, 'id' | 'objectMetadataId' | 'key' | 'type' | 'position'>[];
  lastVisitedViewPerObjectMetadataItem: Record<string, string> | null;
  isViewsMetadataUpToDate: boolean;
}) => {
  // TODO: read the page of the pane being filled once split view is mounted; the
  // second pane's page is ignored for now
  const recordPage = parseSplitViewPagesFromWorkspacePathname(pathname)?.first;
  const isCoreWorkflowIndexPage = isMatchingPathname(
    pathname,
    AppPath.WorkflowIndexPage,
  );
  const isRecordIndexPage =
    isCoreWorkflowIndexPage || recordPage?.type === 'list';
  const isCoreWorkflowShowPage = isMatchingPathname(
    pathname,
    AppPath.WorkflowCoreShowPage,
  );
  const isCoreWorkflowPage = isCoreWorkflowIndexPage || isCoreWorkflowShowPage;
  // The chat page and the whole inbox act on chats: the chat on screen, or
  // the chats selected in the inbox list
  const isAiChatPage =
    isMatchingPathname(pathname, AppPath.AiChat) ||
    isMatchingPathname(pathname, AppPath.AiChatInbox);
  const isRecordShowPage =
    isCoreWorkflowShowPage || isAiChatPage || recordPage?.type === 'record';
  const isStandalonePage = isMatchingPathname(pathname, AppPath.PageLayoutPage);
  const isCoreAgentPage =
    isMatchingPathname(pathname, AppPath.AgentIndexPage) ||
    isMatchingPathname(pathname, AppPath.AgentShowPage);
  const isSettingsPage = isSettingsPath(pathname);

  const objectNamePlural = routeParams?.objectNamePlural;
  const objectNameSingular = isAiChatPage
    ? StandardObjectNameSingular.AgentChatThread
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

  const coreObjectName: CommandMenuCoreObjectName | null = isCoreWorkflowPage
    ? 'workflow'
    : null;

  return {
    coreObjectName,
    shouldComputeContextStore:
      (isRecordIndexPage ||
        isRecordShowPage ||
        isStandalonePage ||
        isSettingsPage ||
        isCoreAgentPage) &&
      isViewsMetadataUpToDate,
    objectMetadataItem,
    viewId: isCoreWorkflowPage || isAiChatPage ? undefined : viewId,
    isRecordIndexPage,
    isRecordShowPage,
    isStandalonePage,
    isSettingsPage,
  };
};
