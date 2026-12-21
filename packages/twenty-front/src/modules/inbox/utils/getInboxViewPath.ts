import { resolvePath } from 'react-router-dom';
import { AppPath, StandardObjectNameSingular } from 'twenty-shared/types';
import { getAppPath, isDefined } from 'twenty-shared/utils';

import { buildSplitViewPathFromPaneLocations } from '@/app/routing/split-view/utils/buildSplitViewPathFromPaneLocations';
import { type WorkspaceRouteObject } from '@/app/routing/types/WorkspaceRouteObject';
import { getRecordShowPagePath } from '@/object-record/record-index/utils/getRecordShowPagePath';

export const getInboxViewPath = ({
  routeObjects,
  objectNamePlural,
  viewId,
  threadId,
}: {
  routeObjects: WorkspaceRouteObject[];
  objectNamePlural: string;
  viewId: string;
  threadId?: string;
}) => {
  const inboxPath = getAppPath(
    AppPath.RecordIndexPage,
    { objectNamePlural },
    { viewId },
  );

  if (!isDefined(threadId)) {
    return inboxPath;
  }

  const threadPath = getRecordShowPagePath({
    objectNameSingular: StandardObjectNameSingular.InboxThread,
    recordId: threadId,
  });

  return (
    buildSplitViewPathFromPaneLocations({
      routeObjects,
      firstPaneLocation: resolvePath(inboxPath),
      secondPaneLocation: resolvePath(threadPath),
    }) ?? threadPath
  );
};
