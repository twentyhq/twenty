import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPlus } from 'twenty-ui/icon';

import { useInboxThreadClick } from '@/inbox/hooks/useInboxThreadClick';

export const InboxNewDirectMessageButton = () => {
  const { t } = useLingui();
  const { handleNewDirectMessageClick } = useInboxThreadClick();

  return (
    <LightIconButton
      emphasis="subtle"
      aria-label={t`New direct message`}
      onClick={() => handleNewDirectMessageClick()}
    >
      <IconPlus />
    </LightIconButton>
  );
};
