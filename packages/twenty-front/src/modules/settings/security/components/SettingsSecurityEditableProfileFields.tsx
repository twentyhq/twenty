import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { EDITABLE_PROFILE_FIELDS_DROPDOWN_ID } from '@/settings/security/constants/EditableProfileFields';
import { MultiSelectControl } from '@/ui/input/components/MultiSelectControl';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconId,
  IconListSearch,
  IconMail,
  IconPhoto,
  IconUser,
  IconUserCircle,
  type IconComponent,
} from 'twenty-ui/icon';

type ProfileFieldOption = {
  value: string;
  label: string;
  Icon: IconComponent;
};

export const SettingsSecurityEditableProfileFields = () => {
  const { t } = useLingui();

  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace } = useUpdateCurrentWorkspace();

  const profileFieldOptions: ProfileFieldOption[] = [
    { value: 'email', label: t`Email`, Icon: IconMail },
    { value: 'firstName', label: t`First Name`, Icon: IconUserCircle },
    { value: 'lastName', label: t`Last Name`, Icon: IconUser },
    { value: 'profilePicture', label: t`Profile Picture`, Icon: IconPhoto },
  ];

  const selectedFields =
    currentWorkspace?.editableProfileFields?.filter(isDefined) ?? [];

  const selectedOptions = profileFieldOptions.filter((option) =>
    selectedFields.includes(option.value),
  );

  const hasSeveralSelectedOptions = selectedOptions.length > 1;

  const getSelectedFieldsText = () => {
    if (selectedOptions.length === 0) {
      return t`None`;
    }

    if (!hasSeveralSelectedOptions) {
      return undefined;
    }

    return plural(selectedOptions.length, {
      one: `# Field`,
      other: `# Fields`,
    });
  };

  const toggleField = (field: string) => {
    const nextFields = selectedFields.includes(field)
      ? selectedFields.filter((value) => value !== field)
      : [...selectedFields, field];

    const normalizedFields = profileFieldOptions
      .map((option) => option.value)
      .filter((value) => nextFields.includes(value));

    void updateCurrentWorkspace({ editableProfileFields: normalizedFields });
  };

  return (
    <SettingsOptionCardContentSelect
      Icon={IconId}
      title={t`Editable Profile Fields`}
      description={t`Fields members with the Edit Profile permission can change`}
      divider
    >
      <DropdownRoot
        dropdownId={EDITABLE_PROFILE_FIELDS_DROPDOWN_ID}
        type="picker"
        multiple
      >
        <Dropdown.Trigger
          render={<div />}
          nativeButton={false}
          disabled={!isDefined(currentWorkspace)}
          aria-label={t`Editable Profile Fields`}
        >
          <MultiSelectControl
            selectedOptions={selectedOptions}
            fixedIcon={hasSeveralSelectedOptions ? IconListSearch : undefined}
            fixedText={getSelectedFieldsText()}
            isDisabled={!currentWorkspace}
            hasRightElement={false}
          />
        </Dropdown.Trigger>
        <DropdownContent side="bottom" align="end" sideOffset={8}>
          <Dropdown.Section>
            {profileFieldOptions.map((option) => (
              <Dropdown.OptionItem
                key={option.value}
                selected={selectedFields.includes(option.value)}
                onSelect={() => toggleField(option.value)}
                startIcon={<SelectOptionIcon Icon={option.Icon} />}
              >
                {option.label}
              </Dropdown.OptionItem>
            ))}
          </Dropdown.Section>
        </DropdownContent>
      </DropdownRoot>
    </SettingsOptionCardContentSelect>
  );
};
