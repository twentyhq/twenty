import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPlus } from 'twenty-ui/icon';

import { useSwitchToNewInboxThread } from '@/inbox/hooks/useSwitchToNewInboxThread';

export const InboxNewDirectMessageButton = () => {
  const { t } = useLingui();
  const { switchToNewInboxThread } = useSwitchToNewInboxThread();

  return (
    <LightIconButton
      emphasis="subtle"
      aria-label={t`New direct message`}
      onClick={() =>
        switchToNewInboxThread({ directMessageWorkspaceMemberIds: [] })
      }
    >
      <IconPlus />
    </LightIconButton>
  );
};
