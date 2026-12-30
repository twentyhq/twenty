import { useLingui } from '@lingui/react/macro';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconPlayerPause, IconPlayerPlay } from 'twenty-ui/icon';

import { usePersistTrigger } from '@/triggers/hooks/usePersistTrigger';
import { type Trigger } from '@/triggers/types/Trigger';

type TriggerPauseButtonProps = {
  trigger: Pick<Trigger, 'id' | 'isActive'>;
  triggerLabel: string;
};

export const TriggerPauseButton = ({
  trigger,
  triggerLabel,
}: TriggerPauseButtonProps) => {
  const { t } = useLingui();
  const { updateTriggerIsActive } = usePersistTrigger();

  return (
    <LightIconButton
      aria-label={
        trigger.isActive ? t`Pause ${triggerLabel}` : t`Resume ${triggerLabel}`
      }
      onClick={() =>
        updateTriggerIsActive({ id: trigger.id, isActive: !trigger.isActive })
      }
    >
      {trigger.isActive ? <IconPlayerPause /> : <IconPlayerPlay />}
    </LightIconButton>
  );
};
