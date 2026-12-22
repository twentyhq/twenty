import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const buildWorkspaceMemberIdByConnectedAccountHandle = ({
  connectedAccounts,
  idByUserWorkspaceId,
}: {
  connectedAccounts: Pick<
    ConnectedAccountEntity,
    'provider' | 'userWorkspaceId' | 'handle'
  >[];
  idByUserWorkspaceId: Partial<Record<string, string>>;
}) => {
  const workspaceMemberIdByHandle = new Map<string, string>();
  const sharedHandles = new Set<string>();

  for (const connectedAccount of connectedAccounts) {
    const handle = connectedAccount.handle.toLowerCase();

    if (connectedAccount.provider === ConnectedAccountProvider.EMAIL_GROUP) {
      sharedHandles.add(handle);
      continue;
    }

    const workspaceMemberId =
      idByUserWorkspaceId[connectedAccount.userWorkspaceId];

    if (!isDefined(workspaceMemberId)) {
      continue;
    }

    const existingWorkspaceMemberId = workspaceMemberIdByHandle.get(handle);

    if (
      isDefined(existingWorkspaceMemberId) &&
      existingWorkspaceMemberId !== workspaceMemberId
    ) {
      sharedHandles.add(handle);
    }

    workspaceMemberIdByHandle.set(handle, workspaceMemberId);
  }

  // An address several members or a shared inbox answer to identifies nobody
  for (const sharedHandle of sharedHandles) {
    workspaceMemberIdByHandle.delete(sharedHandle);
  }

  return workspaceMemberIdByHandle;
};
