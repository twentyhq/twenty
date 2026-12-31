import { AppPath } from 'twenty-shared/types';
import { getAppPath } from 'twenty-shared/utils';

export const getCoreWorkflowLink = ({ id }: { id: string }) =>
  getAppPath(AppPath.WorkflowCoreShowPage, { coreWorkflowId: id });
