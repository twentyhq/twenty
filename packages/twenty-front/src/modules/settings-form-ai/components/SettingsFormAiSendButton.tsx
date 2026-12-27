import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { IconArrowUp } from 'twenty-ui/icon';

type SettingsFormAiSendButtonProps = {
  onSend: () => void;
};

export const SettingsFormAiSendButton = ({
  onSend,
}: SettingsFormAiSendButtonProps) => {
  const { t } = useLingui();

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
