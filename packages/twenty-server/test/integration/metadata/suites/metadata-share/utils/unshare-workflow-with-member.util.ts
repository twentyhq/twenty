/* @license Enterprise */

import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';

export const unshareWorkflowWithMember = ({
  userWorkspaceId,
  ...args
}: {
  coreWorkflowId: string;
  userWorkspaceId: string;
  token?: string;
}) => unshareWorkflow({ ...args, sharedWithUserWorkspaceId: userWorkspaceId });
