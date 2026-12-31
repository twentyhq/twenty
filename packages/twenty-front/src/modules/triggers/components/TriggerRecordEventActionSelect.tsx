import { type MessageDescriptor } from '@lingui/core';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';

import { TRIGGER_WILDCARD } from '@/triggers/constants/TriggerWildcard';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { DATABASE_TRIGGER_TYPES } from '@/workflow/workflow-trigger/constants/DatabaseTriggerTypes';
import { getRecordEventLabelAndIcon } from '@/workflow/workflow-trigger/utils/getRecordEventLabelAndIcon';

type TriggerRecordEventActionSelectProps = {
  dropdownId: string;
  action: string | null;
  wildcardUnavailableReason: MessageDescriptor | null;
  onActionChange: (action: string | null) => void;
  isReadOnly: boolean;
};

export const TriggerRecordEventActionSelect = ({
  dropdownId,
  action,
  wildcardUnavailableReason,
  onActionChange,
  isReadOnly,
}: TriggerRecordEventActionSelectProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();

  const buildOption = (value: string) => {
    const { label, icon } = getRecordEventLabelAndIcon(
      `${TRIGGER_WILDCARD}.${value}`,
    );

    return { label, value, Icon: getIcon(icon) };
  };

  return (
    <Select
      dropdownId={dropdownId}
      label={t`Event`}
      fullWidth
      disabled={isReadOnly}
      value={action ?? TRIGGER_WILDCARD}
      options={[
        ...DATABASE_TRIGGER_TYPES.map(({ event }) => buildOption(event)),
        {
          ...buildOption(TRIGGER_WILDCARD),
          disabled: isDefined(wildcardUnavailableReason),
          description: isDefined(wildcardUnavailableReason)
            ? t(wildcardUnavailableReason)
            : undefined,
        },
      ]}
      onChange={(value) =>
        onActionChange(value === TRIGGER_WILDCARD ? null : value)
      }
      dropdownSideOffset={4}
      dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
    />
  );
};
