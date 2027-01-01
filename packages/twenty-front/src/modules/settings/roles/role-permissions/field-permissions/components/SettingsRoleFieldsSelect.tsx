import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { type SettingsRoleFieldsSelectState } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectState';
import { MultiSelectControl } from '@/ui/input/components/MultiSelectControl';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from '@sniptt/guards';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconEye, IconEyeOff, IconPencil, IconPencilOff } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';

type SettingsRoleFieldsSelectProps = SettingsRoleFieldsSelectState & {
  dropdownId: string;
  mode: SettingsRoleFieldsSelectMode;
  disabled: boolean;
  onFieldAllowedChange: ({
    fieldMetadataItem,
    isAllowed,
  }: {
    fieldMetadataItem: FieldMetadataItem;
    isAllowed: boolean;
  }) => void;
};

export const SettingsRoleFieldsSelect = ({
  dropdownId,
  mode,
  fieldMetadataItems,
  allowedFieldIds,
  lockedReasonByFieldId,
  disabled,
  onFieldAllowedChange,
}: SettingsRoleFieldsSelectProps) => {
  const { t } = useLingui();
  const { getIcon } = useIcons();
  const [searchInputValue, setSearchInputValue] = useState('');

  const isLocked = (field: Pick<FieldMetadataItem, 'id'>) =>
    isDefined(lockedReasonByFieldId[field.id]);

  const editableFieldMetadataItems = fieldMetadataItems.filter(
    (field) => !isLocked(field),
  );

  const handleAllowedFieldIdsChange = (nextAllowedFieldIds: string[]) => {
    for (const field of editableFieldMetadataItems) {
      const isAllowed = nextAllowedFieldIds.includes(field.id);

      if (isAllowed !== allowedFieldIds.includes(field.id)) {
        onFieldAllowedChange({ fieldMetadataItem: field, isAllowed });
      }
    }
  };

  const allowedFieldCount = allowedFieldIds.length;
  const fieldCount = fieldMetadataItems.length;
  const areAllEditableFieldsAllowed = editableFieldMetadataItems.every(
    (field) => allowedFieldIds.includes(field.id),
  );

  const handleAllFieldsSelect = () => {
    handleAllowedFieldIdsChange(
      areAllEditableFieldsAllowed
        ? []
        : fieldMetadataItems.map((field) => field.id),
    );
  };

  const singleAllowedField =
    allowedFieldCount === 1
      ? fieldMetadataItems.find((field) => field.id === allowedFieldIds[0])
      : undefined;

  const singleRestrictedField =
    fieldCount - allowedFieldCount === 1
      ? fieldMetadataItems.find((field) => !allowedFieldIds.includes(field.id))
      : undefined;

  const getControlText = () => {
    if (allowedFieldCount === fieldCount) {
      return t`All fields`;
    }

    if (allowedFieldCount === 0) {
      return t`No fields`;
    }

    if (isDefined(singleRestrictedField)) {
      return singleRestrictedField.label;
    }

    if (isDefined(singleAllowedField)) {
      return singleAllowedField.label;
    }

    return plural(fieldCount, {
      one: `${allowedFieldCount} of # field`,
      other: `${allowedFieldCount} of # fields`,
    });
  };

  const isControlShowingRestriction =
    allowedFieldCount === 0 || isDefined(singleRestrictedField);

  const getControlIcon = () => {
    if (mode === 'read') {
      return isControlShowingRestriction ? IconEyeOff : IconEye;
    }

    return isControlShowingRestriction ? IconPencilOff : IconPencil;
  };

  const matchingFieldMetadataItems = fieldMetadataItems.filter((field) =>
    field.label.toLowerCase().includes(searchInputValue.toLowerCase()),
  );

  const orderedMatchingFieldMetadataItems = [
    ...matchingFieldMetadataItems.filter((field) => !isLocked(field)),
    ...matchingFieldMetadataItems.filter(isLocked),
  ];

  const selectControl = (
    <MultiSelectControl
      selectedOptions={[]}
      fixedIcon={getControlIcon()}
      fixedText={getControlText()}
      isDisabled={disabled}
      selectSizeVariant="small"
    />
  );

  if (disabled) {
    return selectControl;
  }

  return (
    <DropdownRoot
      dropdownId={dropdownId}
      type="picker"
      onOpenChange={(open) => {
        if (!open) {
          setSearchInputValue('');
        }
      }}
    >
      <Dropdown.Trigger render={<div />} nativeButton={false}>
        {selectControl}
      </Dropdown.Trigger>
      <DropdownContent
        width="var(--anchor-width)"
        align="end"
        sideOffset={4}
        aria-label={mode === 'read' ? t`Fields to see` : t`Fields to edit`}
      >
        <Dropdown.Search
          value={searchInputValue}
          onValueChange={setSearchInputValue}
          placeholder={t`Search fields`}
          aria-label={t`Search fields`}
        />
        <Dropdown.Separator />
        <Dropdown.Section>
          <Dropdown.OptionItem
            indicator="checkbox"
            selected={areAllEditableFieldsAllowed}
            closeOnSelect={false}
            description={t`${allowedFieldCount} of ${fieldCount}`}
            onSelect={handleAllFieldsSelect}
          >
            {t`All fields`}
          </Dropdown.OptionItem>
        </Dropdown.Section>
        <Dropdown.Separator />
        {isNonEmptyArray(matchingFieldMetadataItems) ? (
          <Dropdown.SelectionGroup
            aria-label={t`Fields`}
            multiple
            value={allowedFieldIds}
            onValueChange={handleAllowedFieldIdsChange}
          >
            <Dropdown.Section scrollable>
              {orderedMatchingFieldMetadataItems.map((field) => {
                const lockedReason = lockedReasonByFieldId[field.id];

                return (
                  <Dropdown.OptionItem
                    key={field.id}
                    value={field.id}
                    disabled={isDefined(lockedReason)}
                    description={
                      isDefined(lockedReason) ? t(lockedReason) : undefined
                    }
                    startIcon={<SelectOptionIcon Icon={getIcon(field.icon)} />}
                  >
                    {field.label}
                  </Dropdown.OptionItem>
                );
              })}
            </Dropdown.Section>
          </Dropdown.SelectionGroup>
        ) : (
          <Dropdown.Empty>{t`No fields found`}</Dropdown.Empty>
        )}
      </DropdownContent>
    </DropdownRoot>
  );
};
