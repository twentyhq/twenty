import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { getReachableApplications } from 'src/engine/core-modules/application/utils/get-reachable-applications.util';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';

// Only a client built from the whole workspace schema follows the workspace
// metadata version: a scoped one changes with its own application's manifest.
export const isSdkClientOutdated = ({
  application,
  workspace,
}: {
  application: Pick<
    FlatApplication,
    'id' | 'universalIdentifier' | 'sourceType' | 'sdkClientMetadataVersion'
  >;
  workspace: Pick<
    FlatWorkspace,
    'metadataVersion' | 'workspaceCustomApplicationId'
  >;
}): boolean =>
  getReachableApplications({
    callingApplication: application,
    operation: 'read',
    workspaceCustomApplicationId: workspace.workspaceCustomApplicationId,
  }).type === 'all' &&
  application.sdkClientMetadataVersion !== workspace.metadataVersion;
