import { styled } from '@linaria/react';
import { useCallback, useId, useMemo, useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconChevronDown } from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { type JsonValue } from 'type-fest';

import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { MAX_RECORDS_TO_DISPLAY } from '@/object-record/object-filter-dropdown/components/ObjectFilterDropdownRecordSelect';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { FormRelationFilterValueInputDropdownContent } from '@/object-record/record-field/ui/form-types/components/FormRelationFilterValueInputDropdownContent';
import { FormRelationFilterValueInputTrigger } from '@/object-record/record-field/ui/form-types/components/FormRelationFilterValueInputTrigger';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { type RelationFilterValue } from '@/object-record/record-filter/types/RelationFilterValue';
import { buildRelationFilterJsonValue } from '@/object-record/record-filter/utils/buildRelationFilterJsonValue';
import { getRelationFilterSelectedItemIds } from '@/object-record/record-filter/utils/getRelationFilterSelectedItemIds';
import { getRelationFilterValueFromSelectedItemIds } from '@/object-record/record-filter/utils/getRelationFilterValueFromSelectedItemIds';
import { parseRelationFilterValue } from '@/object-record/record-filter/utils/parseRelationFilterValue';
import { useRecordsForSelect } from '@/object-record/select/hooks/useRecordsForSelect';
import { type SelectableItem } from '@/object-record/select/types/SelectableItem';
import { Field } from 'twenty-ui/primitives/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { isStandaloneVariableString } from 'twenty-shared/workflow';
import { useLingui } from '@lingui/react/macro';

const StyledFormSelectContainerWrapper = styled.div<{ readonly?: boolean }>`
  cursor: ${({ readonly }) => (readonly ? 'default' : 'pointer')};
  display: flex;
  height: 32px;
  width: 100%;
`;

const StyledIconButton = styled.div`
  display: flex;
  padding-right: ${themeCssVariables.spacing[2]};
`;

type FormRelationFilterValueInputProps = {
  label?: string;
  objectNameSingular: string;
  defaultValue?: string | null;
  onChange: (value: JsonValue) => void;
  onClear?: () => void;
  readonly?: boolean;
  VariablePicker?: VariablePickerComponent;
};

export const FormRelationFilterValueInput = ({
  label,
  objectNameSingular,
  defaultValue,
  onChange,
  onClear,
  readonly,
  VariablePicker,
}: FormRelationFilterValueInputProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { objectMetadataItem } = useObjectMetadataItem({ objectNameSingular });
  const targetObjectLabelPlural = objectMetadataItem.labelPlural.toLowerCase();

  const componentId = useId();
  const dropdownId = `form-relation-filter-picker-${componentId}`;
  const variablesDropdownId = `${dropdownId}-variables`;

  const [searchFilter, setSearchFilter] = useState('');

  const isVariableValue = isStandaloneVariableString(defaultValue);

  const parsedValue = useMemo(
    () =>
      isVariableValue
        ? {
            isCurrentWorkspaceMemberSelected: false,
            selectedRecordIds: [] as string[],
          }
        : parseRelationFilterValue(defaultValue),
    [defaultValue, isVariableValue],
  );

  const { isCurrentWorkspaceMemberSelected, selectedRecordIds } = parsedValue;

  const { loading, filteredSelectedRecords, recordsToSelect, selectedRecords } =
    useRecordsForSelect({
      searchFilterText: searchFilter,
      selectedIds: selectedRecordIds,
      objectNameSingular,
      limit: 10,
      allowRequestsToTwentyIcons: false,
    });

  const emitChange = useCallback(
    (
      next: Pick<
        RelationFilterValue,
        'isCurrentWorkspaceMemberSelected' | 'selectedRecordIds'
      >,
    ) => {
      const jsonValue = buildRelationFilterJsonValue(next);

      if (jsonValue === '' && onClear) {
        onClear();
        return;
      }

      onChange(jsonValue);
    },
    [onChange, onClear],
  );

  const handleSelectChange = useCallback(
    ({
      itemToSelect,
      isNewSelectedValue,
    }: {
      itemToSelect: Pick<SelectableItem, 'id'>;
      isNewSelectedValue: boolean;
    }) => {
      if (loading) {
        return;
      }

      const selectedItemIds = getRelationFilterSelectedItemIds(parsedValue);

      emitChange(
        getRelationFilterValueFromSelectedItemIds(
          isNewSelectedValue
            ? [...selectedItemIds, itemToSelect.id]
            : selectedItemIds.filter(
                (selectedItemId) => selectedItemId !== itemToSelect.id,
              ),
        ),
      );
    },
    [emitChange, loading, parsedValue],
  );

  const handleVariableTagInsert = useCallback(
    (variable: string) => {
      onChange(variable);
    },
    [onChange],
  );

  const handleUnlinkVariable = useCallback(() => {
    if (isDefined(onClear)) {
      onClear();
      return;
    }

    onChange('');
  }, [onChange, onClear]);

  const triggerDisplayText = useMemo(() => {
    const selectedRecordNames = [
      ...recordsToSelect,
      ...selectedRecords,
      ...filteredSelectedRecords,
    ]
      .filter(
        (record, index, self) =>
          self.findIndex((other) => other.id === record.id) === index,
      )
      .filter((record) => selectedRecordIds.includes(record.id))
      .map((record) => record.name);

    const selectedCurrentMemberNames = isCurrentWorkspaceMemberSelected
      ? [t`Me`]
      : [];

    const selectedItemNames = [
      ...selectedCurrentMemberNames,
      ...selectedRecordNames,
    ];

    if (selectedItemNames.length === 0) {
      return null;
    }

    if (selectedItemNames.length > MAX_RECORDS_TO_DISPLAY) {
      return t`${selectedItemNames.length} ${targetObjectLabelPlural}`;
    }

    return selectedItemNames.join(', ');
  }, [
    filteredSelectedRecords,
    isCurrentWorkspaceMemberSelected,
    recordsToSelect,
    selectedRecordIds,
    selectedRecords,
    t,
    targetObjectLabelPlural,
  ]);

  const triggerContent = (
    <FormRelationFilterValueInputTrigger
      isVariableValue={isVariableValue}
      defaultValue={defaultValue}
      isCurrentWorkspaceMemberSelected={isCurrentWorkspaceMemberSelected}
      triggerDisplayText={triggerDisplayText}
      readonly={readonly}
      onUnlinkVariable={handleUnlinkVariable}
    />
  );

  return (
    <FormFieldInputContainer>
      {label ? <Field.Label>{label}</Field.Label> : null}
      <FormFieldInputRowContainer>
        {readonly ? (
          <StyledFormSelectContainerWrapper readonly>
            <FormFieldInputInnerContainer
              formFieldInputInstanceId={componentId}
              hasRightElement={false}
            >
              {triggerContent}
            </FormFieldInputInnerContainer>
          </StyledFormSelectContainerWrapper>
        ) : (
          <DropdownRoot
            dropdownId={dropdownId}
            type="picker"
            multiple
            onOpenChange={(open) => {
              if (!open) {
                setSearchFilter('');
              }
            }}
          >
            <Dropdown.Trigger
              render={<StyledFormSelectContainerWrapper />}
              nativeButton={false}
            >
              <FormFieldInputInnerContainer
                formFieldInputInstanceId={componentId}
                hasRightElement={isDefined(VariablePicker)}
                hoverable
                preventFocusStackUpdate
              >
                {triggerContent}
                <StyledIconButton>
                  <IconChevronDown
                    size={theme.icon.size.md}
                    color={theme.font.color.light}
                  />
                </StyledIconButton>
              </FormFieldInputInnerContainer>
            </Dropdown.Trigger>
            <DropdownContent
              aria-label={t`Select ${targetObjectLabelPlural}`}
              side="bottom"
              align="start"
              sideOffset={parseInt(theme.spacing[1], 10)}
              width={GenericDropdownContentWidth.ExtraLarge}
            >
              <FormRelationFilterValueInputDropdownContent
                objectNameSingular={objectNameSingular}
                targetObjectLabelPlural={targetObjectLabelPlural}
                searchFilter={searchFilter}
                onSearchChange={setSearchFilter}
                isCurrentWorkspaceMemberSelected={
                  isCurrentWorkspaceMemberSelected
                }
                recordsToSelect={recordsToSelect}
                filteredSelectedRecords={filteredSelectedRecords}
                loading={loading}
                onSelectChange={handleSelectChange}
              />
            </DropdownContent>
          </DropdownRoot>
        )}
        {isDefined(VariablePicker) && !readonly && (
          <VariablePicker
            instanceId={variablesDropdownId}
            disabled={readonly}
            onVariableSelect={handleVariableTagInsert}
            shouldDisplayRecordObjects={true}
            shouldDisplayRecordFields={false}
          />
        )}
      </FormFieldInputRowContainer>
    </FormFieldInputContainer>
  );
};
