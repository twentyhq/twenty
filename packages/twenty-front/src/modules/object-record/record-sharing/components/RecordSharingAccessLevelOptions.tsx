import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconTrash } from 'twenty-ui/icon';

import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';

type RecordSharingAccessLevelOptionsProps<TAccessLevel extends string> = {
  options: SharingAccessLevels<TAccessLevel>['options'];
  value: TAccessLevel;
  onChange?: (value: TAccessLevel) => void;
  onRemove?: () => void;
};

export const RecordSharingAccessLevelOptions = <TAccessLevel extends string>({
  options,
  value,
  onChange,
  onRemove,
}: RecordSharingAccessLevelOptionsProps<TAccessLevel>) => {
  const { t } = useLingui();

  return (
    <>
      <Dropdown.Section>
        {options.map((option) => (
          <Dropdown.OptionItem
            key={option.value}
            startIcon={<option.Icon />}
            selected={option.value === value}
            disabled={!isDefined(onChange)}
            onSelect={() => onChange?.(option.value)}
          >
            {t(option.label)}
          </Dropdown.OptionItem>
        ))}
      </Dropdown.Section>
      {onRemove && (
        <>
          <Dropdown.Separator />
          <Dropdown.Section>
            <Dropdown.ActionItem
              startIcon={<IconTrash />}
              color="danger"
              onClick={onRemove}
            >
              {t`Remove access`}
            </Dropdown.ActionItem>
          </Dropdown.Section>
        </>
      )}
    </>
  );
};
