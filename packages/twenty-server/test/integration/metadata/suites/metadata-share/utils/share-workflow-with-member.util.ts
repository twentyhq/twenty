/* @license Enterprise */

import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';

export const shareWorkflowWithMember = ({
  coreWorkflowId,
  userWorkspaceId,
  token,
}: {
  coreWorkflowId: string;
  userWorkspaceId: string;
  token?: string;
}) =>
  shareWorkflow({
    coreWorkflowId,
    sharedWithUserWorkspaceId: userWorkspaceId,
    token,
  });
