import { isNonEmptyString } from '@sniptt/guards';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';

export const buildWorkspaceMemberIdByHandle = ({
  workspaceMembers,
  idByUserWorkspaceId,
  connectedAccounts,
}: {
  workspaceMembers: Pick<
    FlatWorkspaceMember,
    'id' | 'userEmail' | 'deletedAt'
  >[];
  idByUserWorkspaceId: Partial<Record<string, string>>;
  connectedAccounts: Pick<
    ConnectedAccountEntity,
    'provider' | 'userWorkspaceId' | 'handle' | 'memberEmailAliases'
  >[];
}) => {
  const memberByHandle = new Map<string, string>();
  const sharedHandles = new Set<string>();

  for (const account of connectedAccounts) {
    if (account.provider === ConnectedAccountProvider.EMAIL_GROUP) {
      sharedHandles.add(account.handle.toLowerCase());
      continue;
    }

    const memberId = idByUserWorkspaceId[account.userWorkspaceId];

    if (!isDefined(memberId)) {
      continue;
    }

    for (const address of [
      account.handle,
      ...(account.memberEmailAliases ?? []),
    ]) {
      const handle = address.toLowerCase();
      const existingId = memberByHandle.get(handle);

      if (isDefined(existingId) && existingId !== memberId) {
        sharedHandles.add(handle);
      }

      memberByHandle.set(handle, memberId);
    }
  }

  for (const handle of sharedHandles) {
    memberByHandle.delete(handle);
  }

  // A member's login takes precedence even when another mailbox can send as it.
  for (const member of workspaceMembers) {
    if (!isDefined(member.deletedAt) && isNonEmptyString(member.userEmail)) {
      memberByHandle.set(member.userEmail.toLowerCase(), member.id);
    }
  }

  return memberByHandle;
};
