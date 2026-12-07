/* @license Enterprise */

import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';

export const shareWorkflowWithMember = ({
  userWorkspaceId,
  ...args
}: {
  coreWorkflowId: string;
  userWorkspaceId: string;
  token?: string;
}) => shareWorkflow({ ...args, sharedWithUserWorkspaceId: userWorkspaceId });
