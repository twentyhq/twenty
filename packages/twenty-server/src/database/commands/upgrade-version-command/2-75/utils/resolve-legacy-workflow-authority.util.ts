import { isDefined } from 'twenty-shared/utils';

import { type RunAuthority } from 'src/engine/core-modules/run-identity/types/run-identity.schema';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type FlatWorkflow } from 'src/engine/metadata-modules/flat-workflow/types/flat-workflow.type';

export const resolveLegacyWorkflowAuthority = ({
  flatWorkflow,
  workspaceCustomApplicationId,
  flatWorkspaceMemberMaps,
}: {
  flatWorkflow: Pick<
    FlatWorkflow,
    'id' | 'applicationId' | 'createdByUserWorkspaceId'
  >;
  workspaceCustomApplicationId: string;
  flatWorkspaceMemberMaps: Pick<FlatWorkspaceMemberMaps, 'idByUserWorkspaceId'>;
}): RunAuthority => {
  if (flatWorkflow.applicationId !== workspaceCustomApplicationId) {
    return { type: 'application' };
  }

  const workspaceMemberId = isDefined(flatWorkflow.createdByUserWorkspaceId)
    ? flatWorkspaceMemberMaps.idByUserWorkspaceId[
        flatWorkflow.createdByUserWorkspaceId
      ]
    : undefined;

  // Without a creator these run with the custom application's full access, which the Admin role stands in for
  return isDefined(workspaceMemberId)
    ? { type: 'workspaceMember', workspaceMemberId }
    : { type: 'workflow', workflowId: flatWorkflow.id };
};
