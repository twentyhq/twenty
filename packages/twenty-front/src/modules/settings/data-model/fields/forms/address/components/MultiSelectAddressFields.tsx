import { SelectControl } from '@/ui/input/components/SelectControl';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { type SelectValue } from '@/ui/input/components/internal/select/types';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { Dropdown } from 'twenty-ui/components/navigation';
import { Tag } from 'twenty-ui/primitives/data-display';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { IconRefresh } from 'twenty-ui/icon';
import { useLingui } from '@lingui/react/macro';

type MultiSelectAddressFieldsProps<TValue extends SelectValue> = {
  onChange: (values: TValue[]) => void;
  onReset: () => void;
  options: SelectOption<TValue>[];
  values: TValue[];
};

export const MultiSelectAddressFields = <TValue extends SelectValue>({
  onChange,
  onReset,
  options,
  values,
}: MultiSelectAddressFieldsProps<TValue>) => {
  const { t } = useLingui();
  const [searchInputValue, setSearchInputValue] = useState('');
  const filteredOptions = isNonEmptyString(searchInputValue)
    ? options.filter(({ label }) =>
        label.toLowerCase().includes(searchInputValue.toLowerCase()),
      )
    : options;

  const handleOptionSelected = (value: TValue) => {
    const nextValues = values.includes(value)
      ? values.filter((selectedValue) => selectedValue !== value)
      : [...values, value];

    onChange(nextValues);
  };

  return (
    <DropdownRoot
      dropdownId="addressSubFieldsId"
      type="picker"
      multiple
      onOpenChange={(open) => {
        if (!open) {
          setSearchInputValue('');
        }
      }}
    >
      <Dropdown.Trigger
        render={<div />}
        nativeButton={false}
        aria-label={t`Select address fields`}
      >
        <SelectControl
          selectedOption={{
            label:
              values.length === options.length
                ? t`Default`
                : values.length.toString(),
            value: values.length,
          }}
          selectSizeVariant="small"
        />
      </Dropdown.Trigger>
      <DropdownContent
        sideOffset={0}
        align="end"
        aria-label={t`Select address fields`}
      >
        <Dropdown.Search
          value={searchInputValue}
          onValueChange={setSearchInputValue}
          aria-label={t`Search address fields`}
          placeholder={t`Search`}
        />
        <Dropdown.Separator />
        <Dropdown.Section>
          {filteredOptions.map((option) => (
            <Dropdown.OptionItem
              key={`${option.value}`}
              selected={values.includes(option.value)}
              onSelect={() => handleOptionSelected(option.value)}
              disabled={option.disabled}
            >
              <Tag color="transparent">{option.label}</Tag>
            </Dropdown.OptionItem>
          ))}
        </Dropdown.Section>
        <Dropdown.Separator />
        <Dropdown.Section>
          <Dropdown.ActionItem
            onClick={onReset}
            startIcon={<SelectOptionIcon Icon={IconRefresh} />}
            disabled={values.length === options.length}
          >
            {t`Reset to default`}
          </Dropdown.ActionItem>
        </Dropdown.Section>
      </DropdownContent>
    </DropdownRoot>
  );
};
