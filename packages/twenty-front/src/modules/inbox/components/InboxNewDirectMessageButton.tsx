import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPlus } from 'twenty-ui/icon';

type InboxNewDirectMessageButtonProps = {
  onClick: () => void;
};

export const InboxNewDirectMessageButton = ({
  onClick,
}: InboxNewDirectMessageButtonProps) => {
  const { t } = useLingui();

  return (
    <LightIconButton
      emphasis="subtle"
      aria-label={t`New direct message`}
      onClick={onClick}
    >
      <IconPlus />
    </LightIconButton>
  );
};
