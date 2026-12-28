/* @license Enterprise */

import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';

export const shareWorkflowWithMember = ({
  coreWorkflowId,
  workspaceMemberId,
  token,
}: {
  coreWorkflowId: string;
  workspaceMemberId: string;
  token?: string;
}) =>
  shareWorkflow({
    coreWorkflowId,
    workspaceMemberId,
    token,
  });
