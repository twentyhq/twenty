import { isDefined } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { isConnectedAccountUsableByCaller } from 'src/engine/metadata-modules/connected-account/utils/is-connected-account-usable-by-caller.util';

// An account written into a workflow is consented to: edits are checked against the editor
export const isConnectedAccountUsableByWorkflow = ({
  connectedAccount,
  applicationId,
  userWorkspaceId,
  consentedConnectedAccountIds = [],
}: {
  connectedAccount: Pick<
    ConnectedAccountEntity,
    'id' | 'applicationId' | 'scope' | 'userWorkspaceId' | 'archivedAt'
  > | null;
  applicationId: string;
  userWorkspaceId: string | null;
  consentedConnectedAccountIds?: string[];
}): boolean => {
  if (
    !isDefined(connectedAccount) ||
    connectedAccount.applicationId !== applicationId ||
    isDefined(connectedAccount.archivedAt)
  ) {
    return false;
  }

  if (consentedConnectedAccountIds.includes(connectedAccount.id)) {
    return true;
  }

  return isDefined(userWorkspaceId)
    ? isConnectedAccountUsableByCaller({ connectedAccount, userWorkspaceId })
    : connectedAccount.scope === 'WORKSPACE';
};
