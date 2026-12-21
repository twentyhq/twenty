import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPlus } from 'twenty-ui/icon';

import { useSwitchToNewAiChat } from '@/ai-chat/composer/hooks/useSwitchToNewAiChat';

export const InboxNewDirectMessageButton = () => {
  const { t } = useLingui();
  const { switchToNewAiChat } = useSwitchToNewAiChat();

  return (
    <LightIconButton
      emphasis="subtle"
      aria-label={t`New direct message`}
      onClick={() => switchToNewAiChat({ directMessageWorkspaceMemberIds: [] })}
    >
      <IconPlus />
    </LightIconButton>
  );
};
