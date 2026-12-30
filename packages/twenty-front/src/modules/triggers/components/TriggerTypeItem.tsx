import { type MessageDescriptor } from '@lingui/core';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';

import { TriggerTypeIcon } from '@/triggers/components/TriggerTypeIcon';
import { getTriggerTypeLabelAndIcon } from '@/triggers/utils/getTriggerTypeLabelAndIcon';
import { type Trigger } from '@/triggers/types/Trigger';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

type TriggerTypeItemProps = {
  trigger: Pick<Trigger, 'settings'>;
  unavailableReason?: MessageDescriptor | null;
  onClick: () => void;
};

export const TriggerTypeItem = ({
  trigger,
  unavailableReason,
  onClick,
}: TriggerTypeItemProps) => {
  const { t } = useLingui();

  return (
    <ListItemButton
      disabled={isDefined(unavailableReason)}
      description={
        isDefined(unavailableReason) ? t(unavailableReason) : undefined
      }
      startIcon={
        <ListItemIconContainer>
          <TriggerTypeIcon trigger={trigger} />
        </ListItemIconContainer>
      }
      onClick={onClick}
    >
      {getTriggerTypeLabelAndIcon(trigger).label}
    </ListItemButton>
  );
};
