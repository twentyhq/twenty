/* @license Enterprise */

import { shareWorkflow } from 'test/integration/metadata/suites/metadata-share/utils/share-workflow.util';

import { type MetadataShareAccessLevel } from 'src/engine/permissions/metadata-share/enums/metadata-share-access-level.enum';

export const shareWorkflowWithMember = (input: {
  coreWorkflowId: string;
  workspaceMemberId: string;
  accessLevel?: MetadataShareAccessLevel;
  token?: string;
}) => shareWorkflow(input);
