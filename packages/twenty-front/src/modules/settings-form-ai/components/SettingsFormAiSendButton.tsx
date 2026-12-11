import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { IconArrowUp } from 'twenty-ui/icon';

import { SettingsFormAiStopButton } from '@/settings-form-ai/components/SettingsFormAiStopButton';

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
    return <SettingsFormAiStopButton onStop={onStop} />;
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
