import { SettingsSearchFilterTrigger } from '@/settings/components/SettingsSearchFilterTrigger';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { Dropdown } from 'twenty-ui/components/navigation';
import { SettingsRow } from 'twenty-ui/components/settings';
import { IconSettings } from 'twenty-ui/icon';

type SettingsRolePermissionsObjectsFilterDropdownProps = {
  isAdvancedVisible: boolean;
  onAdvancedVisibleChange: (isAdvancedVisible: boolean) => void;
};

export const SettingsRolePermissionsObjectsFilterDropdown = ({
  isAdvancedVisible,
  onAdvancedVisibleChange,
}: SettingsRolePermissionsObjectsFilterDropdownProps) => {
  const { t } = useLingui();

  return (
    <DropdownRoot
      dropdownId="settings-role-objects-filter-dropdown"
      type="panel"
    >
      <SettingsSearchFilterTrigger />
      <DropdownContent side="bottom" align="end" sideOffset={8} alignOffset={0}>
        <Dropdown.Section>
          <SettingsRow
            startElement={<IconSettings />}
            onCheckedChange={() => onAdvancedVisibleChange(!isAdvancedVisible)}
            checked={isAdvancedVisible}
          >{t`Advanced objects`}</SettingsRow>
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
