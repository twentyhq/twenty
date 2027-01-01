/* @license Enterprise */

import { setMetadataShare } from 'test/integration/metadata/suites/metadata-share/utils/set-metadata-share.util';

export const shareWorkflow = ({
  coreWorkflowId,
  ...share
}: { coreWorkflowId: string } & Omit<
  Parameters<typeof setMetadataShare>[0],
  'metadataName' | 'metadataId'
>) =>
  setMetadataShare({
    metadataName: 'WORKFLOW',
    metadataId: coreWorkflowId,
    ...share,
  });
