import { Chip } from 'twenty-ui/primitives/data-display';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { InboxThreadSenderAvatar } from '@/inbox/components/InboxThreadSenderAvatar';
import { getInboxThreadSender } from '@/inbox/utils/getInboxThreadSender';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type InboxThreadSenderChipProps = {
  coreRecordId: string;
};

export const InboxThreadSenderChip = ({
  coreRecordId,
}: InboxThreadSenderChipProps) => {
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const { senderName } = getInboxThreadSender({
    workspaceMembers: currentWorkspaceMembers,
    senderWorkspaceMemberId: coreRecordId,
  });

  return (
    <Chip
      variant="plain"
      startElement={
        <InboxThreadSenderAvatar senderWorkspaceMemberId={coreRecordId} />
      }
    >
      {senderName}
    </Chip>
  );
};
