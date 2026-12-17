import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { useObjectMetadataSelectHelpers } from '@/object-metadata/hooks/useObjectMetadataSelectHelpers';
import { WEBHOOK_METADATA_OPTIONS } from '@/settings/developers/constants/WebhookMetadataOptions';
import { SelectControl } from '@/ui/input/components/SelectControl';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconBox } from 'twenty-ui/icon';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { useLingui } from '@lingui/react/macro';

const WEBHOOK_ENTITY_DROPDOWN_ID = 'webhook-entity-select';

type WebhookEntitySelectProps = {
  value: string | null;
  onChange: (value: string | null) => void;
  disabled?: boolean;
  dropdownId?: string;
};

export const WebhookEntitySelect = ({
  value,
  onChange,
  disabled = false,
  dropdownId = WEBHOOK_ENTITY_DROPDOWN_ID,
}: WebhookEntitySelectProps) => {
  const { t } = useLingui();
  const { getSelectIconPropsFromObjectMetadataItem } =
    useObjectMetadataSelectHelpers();
  const [searchInput, setSearchInput] = useState('');
  const { objectMetadataItems } = useObjectMetadataItems();

  const metadataOptions: SelectOption<string>[] = WEBHOOK_METADATA_OPTIONS.map(
    ({ label, value, Icon }) => ({ label: t(label), value, Icon }),
  );

  const objectOptions: SelectOption<string>[] = [
    { label: t`All Objects`, value: '*', Icon: IconBox },
    ...[...objectMetadataItems]
      .sort((a, b) => a.labelPlural.localeCompare(b.labelPlural))
      .map((item) => ({
        label: item.labelPlural,
        value: item.nameSingular,
        ...getSelectIconPropsFromObjectMetadataItem(item),
      })),
  ];

  const filteredObjectOptions = objectOptions.filter((option) =>
    option.label.toLowerCase().includes(searchInput.toLowerCase()),
  );

  const filteredMetadataOptions = metadataOptions.filter((option) =>
    option.label.toLowerCase().includes(searchInput.toLowerCase()),
  );

  const selectedOption = !isDefined(value)
    ? { label: t`Select entity`, value: '' }
    : ([...objectOptions, ...metadataOptions].find(
        (option) => option.value === value,
      ) ?? { label: value, value, Icon: IconBox });

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSearchInput('');
    }
  };

  const shouldShowObjects = filteredObjectOptions.length > 0;
  const shouldShowMetadata = filteredMetadataOptions.length > 0;
  const shouldShowSeparator = shouldShowObjects && shouldShowMetadata;

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={handleOpenChange}
    >
      <Dropdown.Trigger
        render={<div />}
        nativeButton={false}
        disabled={disabled}
      >
        <SelectControl
          selectedOption={selectedOption}
          isDisabled={disabled}
          textAccent={!isDefined(value) ? 'placeholder' : 'default'}
        />
      </Dropdown.Trigger>
      <DropdownContent align="start" aria-label={t`Select entity`}>
        <Dropdown.Search
          value={searchInput}
          placeholder={t`Search...`}
          aria-label={t`Search`}
          onValueChange={setSearchInput}
        />
        <Dropdown.Separator />
        <Dropdown.Section scrollable>
          {shouldShowObjects && (
            <Dropdown.Section label={t`Core Objects`}>
              {filteredObjectOptions.map((option) => (
                <Dropdown.OptionItem
                  key={option.value}
                  selected={value === option.value}
                  onSelect={() => onChange(option.value)}
                  startIcon={
                    <SelectOptionIcon
                      Icon={option.Icon}
                      color={option.iconThemeColor}
                    />
                  }
                >
                  {option.label}
                </Dropdown.OptionItem>
              ))}
            </Dropdown.Section>
          )}
          {shouldShowSeparator && <Dropdown.Separator />}
          {shouldShowMetadata && (
            <Dropdown.Section label={t`Metadata`}>
              {filteredMetadataOptions.map((option) => (
                <Dropdown.OptionItem
                  key={option.value}
                  selected={value === option.value}
                  onSelect={() => onChange(option.value)}
                  startIcon={<SelectOptionIcon Icon={option.Icon} />}
                >
                  {option.label}
                </Dropdown.OptionItem>
              ))}
            </Dropdown.Section>
          )}
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
