/* @license Enterprise */

import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';

export const unshareWorkflowWithMember = ({
  coreWorkflowId,
  userWorkspaceId,
  token,
}: {
  coreWorkflowId: string;
  userWorkspaceId: string;
  token?: string;
}) =>
  unshareWorkflow({
    coreWorkflowId,
    sharedWithUserWorkspaceId: userWorkspaceId,
    token,
  });
