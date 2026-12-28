/* @license Enterprise */

import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';
import { type RecordShareAccessLevel } from 'twenty-shared/types';

export const shareWorkflowWithMember = ({
  coreWorkflowId,
  workspaceMemberId,
  accessLevel,
  token,
}: {
  coreWorkflowId: string;
  workspaceMemberId: string;
  accessLevel?: RecordShareAccessLevel;
  token?: string;
}) =>
  shareWorkflow({
    coreWorkflowId,
    workspaceMemberId,
    accessLevel,
    token,
  });
