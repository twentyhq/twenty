import { fieldMetadataItemByIdSelector } from '@/object-metadata/states/fieldMetadataItemByIdSelector';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { AdvancedFilterSidePanelValueFormCompositeFieldInput } from '@/object-record/advanced-filter/side-panel/components/AdvancedFilterSidePanelValueFormCompositeFieldInput';
import { AdvancedFilterContext } from '@/object-record/advanced-filter/states/context/AdvancedFilterContext';
import { getAdvancedFilterObjectFilterDropdownComponentInstanceId } from '@/object-record/advanced-filter/utils/getAdvancedFilterObjectFilterDropdownComponentInstanceId';
import { shouldShowFilterTextInput } from '@/object-record/advanced-filter/utils/shouldShowFilterTextInput';
import { useApplyObjectFilterDropdownFilterValue } from '@/object-record/object-filter-dropdown/hooks/useApplyObjectFilterDropdownFilterValue';
import { fieldMetadataItemUsedInDropdownComponentSelector } from '@/object-record/object-filter-dropdown/states/fieldMetadataItemUsedInDropdownComponentSelector';
import { subFieldNameUsedInDropdownComponentState } from '@/object-record/object-filter-dropdown/states/subFieldNameUsedInDropdownComponentState';
import { configurableViewFilterOperands } from '@/object-record/object-filter-dropdown/utils/configurableViewFilterOperands';
import { FormFieldInput } from '@/object-record/record-field/ui/components/FormFieldInput';
import { FormBooleanFieldInput } from '@/object-record/record-field/ui/form-types/components/FormBooleanFieldInput';
import { FormMultiSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormMultiSelectFieldInput';
import { FormDateRangePicker } from '@/object-record/record-field/ui/form-types/components/FormDateRangePicker';
import { FormRelativeDatePicker } from '@/object-record/record-field/ui/form-types/components/FormRelativeDatePicker';
import { FormTextFieldInput } from '@/object-record/record-field/ui/form-types/components/FormTextFieldInput';
import { FormRelationFilterValueInput } from '@/object-record/record-field/ui/form-types/components/FormRelationFilterValueInput';
import {
  type FieldMetadata,
  type FieldMultiSelectMetadata,
  type FieldSelectMetadata,
} from '@/object-record/record-field/ui/types/FieldMetadata';
import { isFieldRelationManyToOne } from '@/object-record/record-field/ui/types/guards/isFieldRelationManyToOne';
import { filterSelectableFieldOptions } from '@/object-record/record-field/ui/utils/filterSelectableFieldOptions';
import { currentRecordFiltersComponentState } from '@/object-record/record-filter/states/currentRecordFiltersComponentState';
import { useAtomComponentSelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentSelectorValue';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { stringifyRelativeDateFilter } from '@/object-record/record-filter/utils/stringifyRelativeDateFilter';
import { WORKFLOW_TIMEZONE } from '@/workflow/constants/WorkflowTimeZone';
import { isObject, isString } from '@sniptt/guards';
import { useContext } from 'react';
import {
  RecordFilterOperand,
  StandardObjectNameSingular,
  FieldMetadataType,
} from 'twenty-shared/types';
import {
  arrayOfStringsOrVariablesSchema,
  isDefined,
  type RelativeDateFilter,
} from 'twenty-shared/utils';
import { parseBooleanFromStringValue } from 'twenty-shared/workflow';
import { type JsonValue } from 'type-fest';

export const AdvancedFilterSidePanelValueFormInput = ({
  recordFilterId,
}: {
  recordFilterId: string;
}) => {
  const {
    readonly,
    VariablePicker,
    objectMetadataItem,
    isWorkflowFindRecords,
    shouldOfferRecordEntryForEveryRelation,
  } = useContext(AdvancedFilterContext);

  const currentRecordFilters = useAtomComponentStateValue(
    currentRecordFiltersComponentState,
  );

  const dropdownInstanceId =
    getAdvancedFilterObjectFilterDropdownComponentInstanceId(recordFilterId);

  const subFieldNameUsedInDropdown = useAtomComponentStateValue(
    subFieldNameUsedInDropdownComponentState,
    dropdownInstanceId,
  );

  const recordFilter = currentRecordFilters.find(
    (recordFilter) => recordFilter.id === recordFilterId,
  );

  const isDisabled = !recordFilter?.fieldMetadataId || !recordFilter.operand;

  const operandHasNoInput =
    (recordFilter &&
      !configurableViewFilterOperands.has(recordFilter.operand)) ??
    true;

  const { applyObjectFilterDropdownFilterValue } =
    useApplyObjectFilterDropdownFilterValue();

  const handleChange = (newValue: JsonValue) => {
    if (isString(newValue)) {
      applyObjectFilterDropdownFilterValue(newValue);
    } else if (Array.isArray(newValue) || isObject(newValue)) {
      applyObjectFilterDropdownFilterValue(JSON.stringify(newValue));
    } else {
      applyObjectFilterDropdownFilterValue(String(newValue));
    }
  };

  const handleClear = () => {
    applyObjectFilterDropdownFilterValue('');
  };

  const handleRelativeDateFilterChange = (newValue: RelativeDateFilter) => {
    applyObjectFilterDropdownFilterValue(stringifyRelativeDateFilter(newValue));
  };

  const fieldMetadataItemUsedInDropdown = useAtomComponentSelectorValue(
    fieldMetadataItemUsedInDropdownComponentSelector,
    dropdownInstanceId,
  );

  const {
    foundFieldMetadataItem: relationTargetFieldMetadataItem,
    foundObjectMetadataItem: relationTargetObjectMetadataItem,
  } = useAtomFamilySelectorValue(fieldMetadataItemByIdSelector, {
    fieldMetadataItemId: recordFilter?.relationTargetFieldMetadataId ?? '',
  });

  const fieldMetadataItemForValueInput =
    relationTargetFieldMetadataItem ?? fieldMetadataItemUsedInDropdown;

  const objectMetadataItemForValueInput =
    relationTargetObjectMetadataItem ?? objectMetadataItem;

  const fieldDefinition = fieldMetadataItemForValueInput
    ? formatFieldMetadataItemAsFieldDefinition({
        field: fieldMetadataItemForValueInput,
        objectMetadataItem: objectMetadataItemForValueInput,
      })
    : null;

  if (!isDefined(recordFilter)) {
    return null;
  }

  const isFilterableByTextValue = shouldShowFilterTextInput({
    recordFilter,
    subFieldNameUsedInDropdown,
  });

  const isFilterableByMultiSelectValue =
    recordFilter.type === FieldMetadataType.MULTI_SELECT ||
    recordFilter.type === FieldMetadataType.SELECT;

  const isFilterableByDateValue =
    recordFilter.type === FieldMetadataType.DATE ||
    recordFilter.type === FieldMetadataType.DATE_TIME;

  const isRelativeDateFilter =
    isFilterableByDateValue &&
    recordFilter.operand === RecordFilterOperand.IS_RELATIVE;

  if (isDisabled || operandHasNoInput) {
    return null;
  }

  if (isRelativeDateFilter) {
    return (
      <FormRelativeDatePicker
        defaultValue={recordFilter.value}
        onChange={handleRelativeDateFilterChange}
        readonly={readonly}
        isDateTimeField={recordFilter.type === FieldMetadataType.DATE_TIME}
      />
    );
  }

  if (
    isFilterableByDateValue &&
    recordFilter.operand === RecordFilterOperand.IS_BETWEEN
  ) {
    return (
      <FormDateRangePicker
        defaultValue={recordFilter.value}
        onChange={handleChange}
        readonly={readonly}
      />
    );
  }

  if (isFilterableByTextValue) {
    return (
      <FormTextFieldInput
        label=""
        defaultValue={recordFilter.value}
        onChange={handleChange}
        readonly={readonly}
        VariablePicker={VariablePicker}
      />
    );
  }

  if (isDefined(subFieldNameUsedInDropdown)) {
    return (
      <AdvancedFilterSidePanelValueFormCompositeFieldInput
        recordFilter={recordFilter}
        onChange={handleChange}
        onClear={handleClear}
      />
    );
  }

  if (isFilterableByMultiSelectValue) {
    const metadata = fieldDefinition?.metadata as
      | FieldMultiSelectMetadata
      | FieldSelectMetadata
      | undefined;
    return (
      <FormMultiSelectFieldInput
        label=""
        defaultValue={recordFilter.value}
        onChange={handleChange}
        readonly={readonly}
        VariablePicker={VariablePicker}
        options={filterSelectableFieldOptions({
          options: metadata?.options ?? [],
          selectedValues:
            arrayOfStringsOrVariablesSchema.safeParse(recordFilter.value)
              .data ?? [],
        })}
      />
    );
  }

  if (recordFilter.type === FieldMetadataType.BOOLEAN) {
    const parsedValue = parseBooleanFromStringValue(recordFilter.value) as
      | boolean
      | undefined
      | string;

    return (
      <FormBooleanFieldInput
        label=""
        defaultValue={parsedValue}
        onChange={handleChange}
        readonly={readonly}
        VariablePicker={VariablePicker}
      />
    );
  }

  const field = {
    type:
      recordFilter.type === FieldMetadataType.DATE_TIME &&
      recordFilter.operand === RecordFilterOperand.IS
        ? FieldMetadataType.DATE
        : (recordFilter.type as FieldMetadataType),
    label: '',
    metadata: fieldDefinition?.metadata as FieldMetadata,
  };

  const isDirectRelationRecordFilter =
    !isDefined(recordFilter.relationTargetFieldMetadataId) &&
    isFieldRelationManyToOne(field) &&
    (shouldOfferRecordEntryForEveryRelation ||
      field.metadata.relationObjectMetadataNameSingular ===
        StandardObjectNameSingular.WorkspaceMember);

  if (isDirectRelationRecordFilter) {
    return (
      <FormRelationFilterValueInput
        label=""
        objectNameSingular={field.metadata.relationObjectMetadataNameSingular}
        defaultValue={recordFilter.value}
        onChange={handleChange}
        onClear={handleClear}
        readonly={readonly}
        VariablePicker={VariablePicker}
      />
    );
  }

  const shouldUseUTCTimeZone = isWorkflowFindRecords;
  const timeZone = shouldUseUTCTimeZone ? WORKFLOW_TIMEZONE : undefined;

  return (
    <FormFieldInput
      field={field}
      defaultValue={recordFilter.value}
      onChange={handleChange}
      readonly={readonly}
      VariablePicker={VariablePicker}
      timeZone={timeZone}
    />
  );
};
