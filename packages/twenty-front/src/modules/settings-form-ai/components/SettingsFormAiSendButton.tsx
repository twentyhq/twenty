import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { IconArrowUp, IconPlayerStop } from 'twenty-ui/icon';

type SettingsFormAiSendButtonProps = {
  isRunning: boolean;
  onSend: () => void;
  onStop: () => void;
};

export const SettingsFormAiSendButton = ({
  isRunning,
  onSend,
  onStop,
}: SettingsFormAiSendButtonProps) => {
  const { t } = useLingui();

  if (isRunning) {
    return (
      <IconButton
        variant="solid"
        color="accent"
        shape="round"
        size="sm"
        aria-label={t`Stop response`}
        aria-busy
        onClick={onStop}
      >
        <IconPlayerStop />
      </IconButton>
    );
  }

  return (
    <IconButton
      variant="solid"
      color="accent"
      shape="round"
      size="sm"
      aria-label={t`Send message`}
      onClick={onSend}
    >
      <IconArrowUp />
    </IconButton>
  );
};
