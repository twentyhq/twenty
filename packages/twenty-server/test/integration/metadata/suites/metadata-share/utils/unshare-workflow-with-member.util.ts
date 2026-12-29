/* @license Enterprise */

import { unshareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/unshare-workflow.util';

export const unshareWorkflowWithMember = ({
  coreWorkflowId,
  workspaceMemberId,
  token,
}: {
  coreWorkflowId: string;
  workspaceMemberId: string;
  token?: string;
}) =>
  unshareWorkflow({
    coreWorkflowId,
    workspaceMemberId,
    token,
  });
