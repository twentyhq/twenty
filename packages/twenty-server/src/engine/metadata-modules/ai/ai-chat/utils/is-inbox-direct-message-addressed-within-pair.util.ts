import { type InboxThreadWorkspaceEntity } from 'src/engine/metadata-modules/ai/ai-history/standard-objects/inbox-thread.workspace-entity';

export const isInboxDirectMessageAddressedWithinPair = ({
  thread,
  senderWorkspaceMemberId,
  addressedWorkspaceMemberIds,
}: {
  thread: Pick<
    InboxThreadWorkspaceEntity,
    | 'directMessageFirstWorkspaceMemberId'
    | 'directMessageSecondWorkspaceMemberId'
  >;
  senderWorkspaceMemberId: string;
  addressedWorkspaceMemberIds: string[];
}): boolean => {
  const pairWorkspaceMemberIds = [
    thread.directMessageFirstWorkspaceMemberId,
    thread.directMessageSecondWorkspaceMemberId,
  ];

  return (
    pairWorkspaceMemberIds.includes(senderWorkspaceMemberId) &&
    addressedWorkspaceMemberIds.every((workspaceMemberId) =>
      pairWorkspaceMemberIds.includes(workspaceMemberId.toLowerCase()),
    )
  );
};
