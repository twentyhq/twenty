import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';

import { INBOX_CHANNEL_ACCESS_LEVELS } from '@/inbox/sharing/constants/InboxChannelAccessLevels';
import { useInboxChannelSharing } from '@/inbox/sharing/hooks/useInboxChannelSharing';
import { sharedInboxChannelIdComponentState } from '@/inbox/sharing/states/sharedInboxChannelIdComponentState';
import { SidePanelShareRecordContent } from '@/side-panel/pages/share-record/components/SidePanelShareRecordContent';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';

const SidePanelShareInboxChannelPageContent = ({
  channelId,
}: {
  channelId: string;
}) => {
  const { t } = useLingui();
  const { sharingState, shareIdsWithoutAiAccess } =
    useInboxChannelSharing(channelId);

  return (
    <SidePanelShareRecordContent
      objectLabelPlural={t`Channels`}
      description={t`People you add read and reply in this channel. Access to all channels is set on each role.`}
      readOnlyDescription={undefined}
      accessLevels={INBOX_CHANNEL_ACCESS_LEVELS}
      sharingState={sharingState}
      getShareNote={({ id }) =>
        shareIdsWithoutAiAccess.includes(id)
          ? t`Can't open channels yet: needs a role with AI access`
          : undefined
      }
    />
  );
};

export const SidePanelShareInboxChannelPage = () => {
  const sharedInboxChannelId = useAtomComponentStateValue(
    sharedInboxChannelIdComponentState,
  );

  return isDefined(sharedInboxChannelId) ? (
    <SidePanelShareInboxChannelPageContent
      key={sharedInboxChannelId}
      channelId={sharedInboxChannelId}
    />
  ) : null;
};
