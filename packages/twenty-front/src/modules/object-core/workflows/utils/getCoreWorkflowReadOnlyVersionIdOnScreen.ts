import { matchPath } from 'react-router-dom';
import { AppPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

export const getCoreWorkflowReadOnlyVersionIdOnScreen = ({
  pathname,
  search,
  coreWorkflowId,
}: {
  pathname: string;
  search: string;
  coreWorkflowId: string;
}): string | undefined => {
  const workflowShowPageMatch = matchPath(
    AppPath.WorkflowCoreShowPage,
    pathname,
  );

  if (workflowShowPageMatch?.params.coreWorkflowId !== coreWorkflowId) {
    return undefined;
  }

  const requestedVersionId = new URLSearchParams(search).get('version');

  return isDefined(requestedVersionId) ? requestedVersionId : undefined;
};
