import { isDefined, isNonEmptyString } from 'twenty-shared/utils';

export type WorkspaceMemberHandleRow = {
  id: string;
  userId: string;
  userEmail: string | null;
};

export type ConnectedAccountHandleRow = {
  handle: string;
  handleAliases: string[] | null;
  userId: string;
};

export const buildWorkspaceMemberIdByHandleForBackfill = ({
  workspaceMembers,
  connectedAccounts,
}: {
  workspaceMembers: WorkspaceMemberHandleRow[];
  connectedAccounts: ConnectedAccountHandleRow[];
}): Map<string, string> => {
  const workspaceMemberIdByUserId = new Map(
    workspaceMembers.map(({ id, userId }) => [userId, id]),
  );
  const workspaceMemberIdByHandle = new Map<string, string>();
  const handlesOfSeveralWorkspaceMembers = new Set<string>();

  for (const { handle, handleAliases, userId } of connectedAccounts) {
    const workspaceMemberId = workspaceMemberIdByUserId.get(userId);

    if (!isDefined(workspaceMemberId)) {
      continue;
    }

    for (const accountHandle of [handle, ...(handleAliases ?? [])]
      .filter(isNonEmptyString)
      .map((value) => value.toLowerCase())) {
      const existingWorkspaceMemberId =
        workspaceMemberIdByHandle.get(accountHandle);

      if (
        isDefined(existingWorkspaceMemberId) &&
        existingWorkspaceMemberId !== workspaceMemberId
      ) {
        handlesOfSeveralWorkspaceMembers.add(accountHandle);
      }

      workspaceMemberIdByHandle.set(accountHandle, workspaceMemberId);
    }
  }

  for (const handle of handlesOfSeveralWorkspaceMembers) {
    workspaceMemberIdByHandle.delete(handle);
  }

  for (const { id, userEmail } of workspaceMembers) {
    if (isNonEmptyString(userEmail)) {
      workspaceMemberIdByHandle.set(userEmail.toLowerCase(), id);
    }
  }

  return workspaceMemberIdByHandle;
};
