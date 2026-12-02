import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { getWorkspaceMemberNameOrEmail } from 'twenty-shared/workspace';
import { Chip } from 'twenty-ui/primitives/data-display';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { AvatarOrIcon } from '@/ui/field/display/components/internal/AvatarOrIcon/AvatarOrIcon';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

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
        <AvatarOrIcon
          name={senderName}
          colorSeed={coreRecordId}
          shape="circle"
          src={getAbsoluteImageUrl(sender?.avatarUrl ?? undefined)}
        />
      }
    >
      {senderName}
    </Chip>
  );
};
