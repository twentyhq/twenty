import { useLingui } from '@lingui/react/macro';
import { IconButton } from 'twenty-ui/components/input';
import { IconPlayerStop } from 'twenty-ui/icon';

type SettingsFormAiStopButtonProps = {
  onStop: () => void;
};

export const SettingsFormAiStopButton = ({
  onStop,
}: SettingsFormAiStopButtonProps) => {
  const { t } = useLingui();

  return (
    <IconButton
      variant="solid"
      color="accent"
      shape="round"
      size="sm"
      aria-label={t`Stop response`}
      tooltip={t`Stop`}
      aria-busy
      onClick={onStop}
    >
      <IconPlayerStop />
    </IconButton>
  );
};
