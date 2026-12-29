import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { Chip } from 'twenty-ui/primitives/data-display';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { InboxThreadSenderAvatar } from '@/inbox/components/InboxThreadSenderAvatar';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type InboxThreadSenderChipProps = {
  coreRecordId: string;
};

export const InboxThreadSenderChip = ({
  coreRecordId,
}: InboxThreadSenderChipProps) => {
  const { t } = useLingui();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );

  const sender = currentWorkspaceMembers.find(({ id }) => id === coreRecordId);
  const senderName = isDefined(sender)
    ? getWorkspaceMemberNameOrEmail(sender)
    : t`Former member`;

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
