import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

import { type ConnectedAccountEntity } from 'src/engine/metadata-modules/connected-account/entities/connected-account.entity';
import { getConnectedAccountHandles } from 'src/engine/metadata-modules/connected-account/utils/get-connected-account-handles.util';
import { type WorkspaceMemberWorkspaceEntity } from 'src/modules/workspace-member/standard-objects/workspace-member.workspace-entity';

export type ConnectedAccountWithUserId = Pick<
  ConnectedAccountEntity,
  'handle' | 'handleAliases'
> & { userId: string };

export const buildWorkspaceMemberIdByHandle = ({
  workspaceMembers,
  connectedAccounts,
}: {
  workspaceMembers: Pick<
    WorkspaceMemberWorkspaceEntity,
    'id' | 'userId' | 'userEmail'
  >[];
  connectedAccounts: ConnectedAccountWithUserId[];
}): Map<string, string> => {
  const workspaceMemberIdByUserId = new Map(
    workspaceMembers.map((workspaceMember) => [
      workspaceMember.userId,
      workspaceMember.id,
    ]),
  );

  const workspaceMemberIdByHandle = new Map<string, string>();
  const handlesOfSeveralWorkspaceMembers = new Set<string>();

  for (const connectedAccount of connectedAccounts) {
    const workspaceMemberId = workspaceMemberIdByUserId.get(
      connectedAccount.userId,
    );

    if (!isDefined(workspaceMemberId)) {
      continue;
    }

    for (const handle of getConnectedAccountHandles({ connectedAccount })) {
      const existingWorkspaceMemberId = workspaceMemberIdByHandle.get(handle);

      if (
        isDefined(existingWorkspaceMemberId) &&
        existingWorkspaceMemberId !== workspaceMemberId
      ) {
        handlesOfSeveralWorkspaceMembers.add(handle);
      }

      workspaceMemberIdByHandle.set(handle, workspaceMemberId);
    }
  }

  for (const handle of handlesOfSeveralWorkspaceMembers) {
    workspaceMemberIdByHandle.delete(handle);
  }

  for (const workspaceMember of workspaceMembers) {
    if (isNonEmptyString(workspaceMember.userEmail)) {
      workspaceMemberIdByHandle.set(
        workspaceMember.userEmail.toLowerCase(),
        workspaceMember.id,
      );
    }
  }

  return workspaceMemberIdByHandle;
};
