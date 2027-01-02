import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { styled } from '@linaria/react';
import { plural } from '@lingui/core/macro';
import { useState } from 'react';

import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useObjectMetadataSelectHelpers } from '@/object-metadata/hooks/useObjectMetadataSelectHelpers';
import { isAdvancedRelationTargetObjectMetadata } from '@/object-metadata/utils/isAdvancedRelationTargetObjectMetadata';
import { isObjectMetadataEligibleAsRelationTarget } from '@/object-metadata/utils/isObjectMetadataEligibleAsRelationTarget';
import { MultiSelectControl } from '@/ui/input/components/MultiSelectControl';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { isNonEmptyArray, isNonEmptyString } from '@sniptt/guards';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconBox } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

type SettingsMorphRelationMultiSelectProps = {
  disabled?: boolean;
  label: string;
  onChange: (value: string[]) => void;
  selectedObjectMetadataIds: string[];
  error?: string;
};

const StyledContainer = styled.div`
  width: 100%;
`;

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.light};
  display: block;
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

const StyledError = styled.span`
  color: ${themeCssVariables.color.red};
  display: block;
  font-size: ${themeCssVariables.font.size.xs};
  margin-top: ${themeCssVariables.spacing[1]};
`;

export const SettingsMorphRelationMultiSelect = ({
  disabled,
  label,
  onChange,
  selectedObjectMetadataIds,
  error,
}: SettingsMorphRelationMultiSelectProps) => {
  const { t } = useLingui();
  const [searchInputValue, setSearchInputValue] = useState('');

  const { getSelectIconPropsFromObjectMetadataItem } =
    useObjectMetadataSelectHelpers();
  const { activeObjectMetadataItems } = useFilteredObjectMetadataItems();

  const options = activeObjectMetadataItems
    .filter(isObjectMetadataEligibleAsRelationTarget)
    .sort((item1, item2) =>
      item1.labelSingular.localeCompare(item2.labelSingular),
    )
    .map((objectMetadataItem) => ({
      label: objectMetadataItem.labelSingular,
      objectMetadataId: objectMetadataItem.id,
      isAdvanced: isAdvancedRelationTargetObjectMetadata(objectMetadataItem),
      ...getSelectIconPropsFromObjectMetadataItem(objectMetadataItem),
    }));

  const selectedOptions = options.filter((option) =>
    selectedObjectMetadataIds.includes(option.objectMetadataId),
  );

  const matchingOptions = isNonEmptyString(searchInputValue)
    ? options.filter(({ label: optionLabel }) =>
        optionLabel.toLowerCase().includes(searchInputValue.toLowerCase()),
      )
    : options;

  const regularOptions = matchingOptions.filter(
    ({ isAdvanced }) => !isAdvanced,
  );

  const advancedOptions = matchingOptions.filter(
    ({ isAdvanced }) => isAdvanced,
  );

  const isDisabled = disabled || options.length <= 1;

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setSearchInputValue('');
    }
  };

  const renderOption = (option: (typeof options)[number]) => (
    <Dropdown.OptionItem
      key={option.objectMetadataId}
      value={option.objectMetadataId}
      startIcon={
        <SelectOptionIcon
          Icon={option.Icon ?? undefined}
          color={option.iconThemeColor}
        />
      }
    >
      {option.label}
    </Dropdown.OptionItem>
  );

  const selectControl = (
    <MultiSelectControl
      selectedOptions={selectedOptions}
      fixedIcon={selectedOptions.length < 2 ? undefined : IconBox}
      fixedText={
        selectedOptions.length < 2
          ? undefined
          : plural(selectedOptions.length, {
              one: `# Object`,
              other: `# Objects`,
            })
      }
      isDisabled={isDisabled}
    />
  );

  return (
    <StyledContainer>
      <StyledLabel>{label}</StyledLabel>
      {isDisabled ? (
        selectControl
      ) : (
        <DropdownRoot
          dropdownId="object-destination-select"
          type="picker"
          onOpenChange={handleOpenChange}
        >
          <Dropdown.Trigger render={<div />} nativeButton={false}>
            {selectControl}
          </Dropdown.Trigger>
          <DropdownContent
            width={GenericDropdownContentWidth.Medium}
            align="start"
            aria-label={label}
          >
            <Dropdown.Search
              value={searchInputValue}
              onValueChange={setSearchInputValue}
              placeholder={t`Search`}
              aria-label={t`Search`}
            />
            {isNonEmptyArray(matchingOptions) && <Dropdown.Separator />}
            {isNonEmptyArray(matchingOptions) && (
              <Dropdown.SelectionGroup
                aria-label={label}
                multiple
                value={selectedObjectMetadataIds}
                onValueChange={onChange}
              >
                <Dropdown.Section scrollable>
                  {isNonEmptyArray(regularOptions) && (
                    <Dropdown.Section>
                      {regularOptions.map(renderOption)}
                    </Dropdown.Section>
                  )}
                  {isNonEmptyArray(regularOptions) &&
                    isNonEmptyArray(advancedOptions) && <Dropdown.Separator />}
                  {isNonEmptyArray(advancedOptions) && (
                    <Dropdown.Section label={t`Advanced`}>
                      {advancedOptions.map(renderOption)}
                    </Dropdown.Section>
                  )}
                </Dropdown.Section>
              </Dropdown.SelectionGroup>
            )}
          </DropdownContent>
        </DropdownRoot>
      )}
      {isNonEmptyString(error) && <StyledError>{error}</StyledError>}
    </StyledContainer>
  );
};
