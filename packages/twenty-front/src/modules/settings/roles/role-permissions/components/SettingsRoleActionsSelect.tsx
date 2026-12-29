import { type SettingsRoleActionOption } from '@/settings/roles/role-permissions/types/SettingsRoleActionOption';
import { getActionsSummary } from '@/settings/roles/role-permissions/utils/getActionsSummary';
import { MultiSelectControl } from '@/ui/input/components/MultiSelectControl';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { type IconComponent } from 'twenty-ui/icon';

type SettingsRoleActionsSelectProps<TAction extends string> = {
  dropdownId: string;
  options: SettingsRoleActionOption<TAction>[];
  selectedActions: TAction[];
  onChange: (selectedActions: TAction[]) => void;
  disabled?: boolean;
  summary?: { label: string; Icon: IconComponent };
};

export const SettingsRoleActionsSelect = <TAction extends string>({
  dropdownId,
  options,
  selectedActions,
  onChange,
  disabled = false,
  summary,
}: SettingsRoleActionsSelectProps<TAction>) => {
  const { t } = useLingui();

  const { label, Icon } =
    summary ??
    getActionsSummary(
      options.filter(({ value }) => selectedActions.includes(value)),
    );

  const selectControl = (
    <MultiSelectControl
      selectedOptions={[]}
      fixedIcon={Icon}
      fixedText={label}
      isDisabled={disabled}
      selectSizeVariant="small"
    />
  );

  if (disabled) {
    return selectControl;
  }

  return (
    <DropdownRoot dropdownId={dropdownId} type="picker">
      <Dropdown.Trigger render={<div />} nativeButton={false}>
        {selectControl}
      </Dropdown.Trigger>
      <DropdownContent
        width="var(--anchor-width)"
        align="end"
        sideOffset={4}
        aria-label={t`Allowed actions`}
      >
        <Dropdown.SelectionGroup
          aria-label={t`Allowed actions`}
          multiple
          value={selectedActions}
          onValueChange={(nextSelectedValues) =>
            onChange(
              options
                .map(({ value }) => value)
                .filter((value) => nextSelectedValues.includes(value)),
            )
          }
        >
          <Dropdown.Section>
            {options.map((option) => (
              <Dropdown.OptionItem
                key={option.value}
                value={option.value}
                disabled={option.isLocked}
                description={option.description}
                startIcon={<SelectOptionIcon Icon={option.Icon} />}
              >
                {option.label}
              </Dropdown.OptionItem>
            ))}
          </Dropdown.Section>
        </Dropdown.SelectionGroup>
      </DropdownContent>
    </DropdownRoot>
  );
};
