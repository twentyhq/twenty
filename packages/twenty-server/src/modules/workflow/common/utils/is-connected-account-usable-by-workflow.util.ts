import { isDefined } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';

// Bound to the workflow creator, not the editor: a creator keeps others out by making the workflow private
export const isConnectedAccountUsableByWorkflow = ({
  connectedAccount,
  applicationId,
  workflowCreatedByUserWorkspaceId,
}: {
  connectedAccount: Pick<
    ConnectedAccountEntity,
    'applicationId' | 'scope' | 'userWorkspaceId'
  > | null;
  applicationId: string;
  workflowCreatedByUserWorkspaceId: string | null;
}): boolean => {
  if (
    !isDefined(connectedAccount) ||
    connectedAccount.applicationId !== applicationId
  ) {
    return false;
  }

  return isDefined(workflowCreatedByUserWorkspaceId)
    ? isConnectedAccountUsableByCaller({
        connectedAccount,
        userWorkspaceId: workflowCreatedByUserWorkspaceId,
      })
    : connectedAccount.scope === 'WORKSPACE';
};
