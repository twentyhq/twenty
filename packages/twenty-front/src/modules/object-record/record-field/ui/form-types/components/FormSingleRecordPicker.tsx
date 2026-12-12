import { useObjectMetadataItem } from '@/object-metadata/hooks/useObjectMetadataItem';
import { buildIdentifierGqlFields } from '@/object-record/graphql/record-gql-fields/utils/buildIdentifierGqlFields';
import { useFindOneRecord } from '@/object-record/hooks/useFindOneRecord';
import { FormFieldInputContainer } from '@/ui/input/components/FormFieldInputContainer';
import { FormFieldInputInnerContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputInnerContainer';
import { FormFieldInputRowContainer } from '@/object-record/record-field/ui/form-types/components/FormFieldInputRowContainer';
import { FormSingleRecordFieldChip } from '@/object-record/record-field/ui/form-types/components/FormSingleRecordFieldChip';
import {
  type RecordId,
  type Variable,
} from '@/object-record/record-field/ui/form-types/types/RecordPickerValue';
import { type FormFieldInputVariant } from '@/ui/input/types/FormFieldInputVariant';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { SingleRecordPicker } from '@/object-record/record-picker/single-record-picker/components/SingleRecordPicker';
import { singleRecordPickerSearchFilterComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSearchFilterComponentState';
import { singleRecordPickerSelectedIdComponentState } from '@/object-record/record-picker/single-record-picker/states/singleRecordPickerSelectedIdComponentState';
import { type RecordPickerPickableMorphItem } from '@/object-record/record-picker/types/RecordPickerPickableMorphItem';
import { Field } from 'twenty-ui/primitives/input';
import { Dropdown } from '@/ui/layout/dropdown/components/Dropdown';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useCloseDropdown } from '@/ui/layout/dropdown/hooks/useCloseDropdown';
import { useOpenDropdown } from '@/ui/layout/dropdown/hooks/useOpenDropdown';
import { useSetAtomComponentState } from '@/ui/utilities/state/jotai/hooks/useSetAtomComponentState';
import { isStandaloneVariableString } from 'twenty-shared/workflow';
import { hasFullFormFieldBorder } from '@/ui/input/utils/hasFullFormFieldBorder';
import { styled } from '@linaria/react';
import {
  type KeyboardEvent,
  useCallback,
  useId,
  useMemo,
  useState,
} from 'react';
import { CustomError, isDefined, isValidUuid } from 'twenty-shared/utils';
import { Key } from 'ts-key-enum';
import { doNotTranslate } from 'twenty-shared/i18n';
import { IconChevronDown, IconForbid } from 'twenty-ui/icon';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

const StyledFormSelectContainerWrapper = styled.div<{
  readonly?: boolean;
  hasOutline?: boolean;
  $variant?: FormFieldInputVariant;
}>`
  cursor: ${({ readonly }) => (readonly ? 'default' : 'pointer')};
  display: flex;
  height: ${({ $variant }) =>
    $variant === 'transparent' ? themeCssVariables.spacing[6] : '32px'};
  min-width: 0;
  outline: ${({ hasOutline = true }) => (hasOutline ? 'revert' : 'none')};
  width: 100%;
`;

const StyledIconButton = styled.div<{ $variant?: FormFieldInputVariant }>`
  display: flex;
  padding-right: ${({ $variant }) =>
    $variant === 'transparent' ? '0' : themeCssVariables.spacing[2]};
`;

const StyledDropdownContainer = styled.div<{
  $variant?: FormFieldInputVariant;
}>`
  align-items: ${({ $variant }) =>
    $variant === 'transparent' ? 'center' : 'stretch'};
  display: flex;
  flex: 1;
  min-width: 0;
`;

const StyledVariablePickerContainer = styled.div`
  display: flex;
  flex-shrink: 0;
`;

type FormSingleRecordPickerValue =
  | {
      type: 'static';
      value: RecordId;
    }
  | {
      type: 'variable';
      value: Variable;
    }
  | {
      type: 'no-record';
      value: null;
    };

export type FormSingleRecordPickerProps = {
  label?: string;
  defaultValue?: RecordId | Variable | null;
  onChange: (value: RecordId | Variable | null) => void;
  onClear?: () => void;
  onCreate?: (searchInput?: string) => void | Promise<void>;
  objectNameSingulars: string[];
  selectedObjectNameSingular?: string;
  onMorphItemSelected?: (
    selectedMorphItem: RecordPickerPickableMorphItem,
  ) => void;
  disabled?: boolean;
  testId?: string;
  VariablePicker?: VariablePickerComponent;
  shouldDisplayRecordFieldsInVariablePicker?: boolean;
  dropdownId?: string;
  variant?: FormFieldInputVariant;
};

export const FormSingleRecordPicker = ({
  label,
  defaultValue,
  objectNameSingulars,
  selectedObjectNameSingular,
  onChange,
  onClear,
  onMorphItemSelected,
  onCreate,
  disabled,
  testId,
  VariablePicker,
  shouldDisplayRecordFieldsInVariablePicker = false,
  dropdownId: dropdownIdFromProps,
  variant,
}: FormSingleRecordPickerProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  const resolvedObjectNameSingular =
    selectedObjectNameSingular ?? objectNameSingulars[0];

  const draftValue: FormSingleRecordPickerValue =
    defaultValue === null
      ? { type: 'no-record', value: null }
      : isStandaloneVariableString(defaultValue)
        ? { type: 'variable', value: defaultValue }
        : { type: 'static', value: (defaultValue as string | undefined) ?? '' };

  if (objectNameSingulars.length === 0) {
    throw new CustomError(
      doNotTranslate(
        'Object is missing while building form single record picker',
      ),
      'FORM_SINGLE_RECORD_PICKER_OBJECT_NAME_SINGULAR_IS_MISSING',
    );
  }

  const { objectMetadataItem } = useObjectMetadataItem({
    objectNameSingular: resolvedObjectNameSingular,
  });

  const recordChipGqlFields = useMemo(
    () => buildIdentifierGqlFields(objectMetadataItem),
    [objectMetadataItem],
  );

  const { record: selectedRecord } = useFindOneRecord({
    objectRecordId:
      isDefined(defaultValue) && !isStandaloneVariableString(defaultValue)
        ? defaultValue
        : '',
    objectNameSingular: resolvedObjectNameSingular,
    recordGqlFields: recordChipGqlFields,
    withSoftDeleted: true,
    skip: !isDefined(defaultValue) || !isValidUuid(defaultValue),
  });

  const componentId = useId();
  const dropdownId = dropdownIdFromProps ?? `form-record-picker-${componentId}`;
  const variablesDropdownId = `form-record-picker-${componentId}-variables`;
  const triggerId = `form-record-picker-${componentId}-trigger`;
  const hasRightElement = isDefined(VariablePicker) && !disabled;
  const [isTriggerFocused, setIsTriggerFocused] = useState(false);

  const { closeDropdown } = useCloseDropdown();
  const { openDropdown } = useOpenDropdown();

  const setSingleRecordPickerSearchFilter = useSetAtomComponentState(
    singleRecordPickerSearchFilterComponentState,
    dropdownId,
  );

  const handleCloseRelationPickerDropdown = useCallback(() => {
    setSingleRecordPickerSearchFilter('');

    if (document.activeElement === document.body) {
      document.getElementById(triggerId)?.focus();
    }
  }, [setSingleRecordPickerSearchFilter, triggerId]);

  const handleMorphItemSelected = (
    selectedMorphItem: RecordPickerPickableMorphItem | null | undefined,
  ) => {
    if (!isDefined(selectedMorphItem) || selectedMorphItem === null) {
      if (defaultValue === null) {
        onClear?.();
      } else {
        onChange(null);
      }
      closeDropdown(dropdownId);

      return;
    }

    if (defaultValue === selectedMorphItem.recordId) {
      onClear?.();
    } else if (isDefined(onMorphItemSelected)) {
      onMorphItemSelected(selectedMorphItem);
    } else {
      onChange(selectedMorphItem.recordId);
    }
    closeDropdown(dropdownId);
  };

  const handleCreateRecord = async (searchInput?: string) => {
    await onCreate?.(searchInput);
    closeDropdown(dropdownId);
  };

  const handleVariableTagInsert = (variable: string) => {
    onChange?.(variable);
  };

  const handleUnlinkVariable = (event?: React.MouseEvent<HTMLDivElement>) => {
    event?.stopPropagation();
    onClear?.();
  };

  const setSingleRecordPickerSelectedId = useSetAtomComponentState(
    singleRecordPickerSelectedIdComponentState,
    dropdownId,
  );

  const handleOpenDropdown = () => {
    if (defaultValue === null) {
      setSingleRecordPickerSelectedId(undefined);
      return;
    }

    if (
      isDefined(draftValue.value) &&
      !isStandaloneVariableString(draftValue.value)
    ) {
      setSingleRecordPickerSelectedId(draftValue.value);
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (
      event.target !== event.currentTarget ||
      (event.key !== Key.Enter && event.key !== ' ')
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    openDropdown({ dropdownComponentInstanceIdFromProps: dropdownId });
  };

  return (
    <FormFieldInputContainer data-testid={testId}>
      {label ? <Field.Label>{label}</Field.Label> : null}
      <FormFieldInputRowContainer>
        {disabled ? (
          <StyledFormSelectContainerWrapper readonly $variant={variant}>
            <FormFieldInputInnerContainer
              formFieldInputInstanceId={componentId}
              hasRightElement={false}
              variant={variant}
            >
              <FormSingleRecordFieldChip
                draftValue={draftValue}
                selectedRecord={selectedRecord}
                objectNameSingular={resolvedObjectNameSingular}
                onRemove={handleUnlinkVariable}
                disabled={disabled}
                variant={variant}
              />
            </FormFieldInputInnerContainer>
          </StyledFormSelectContainerWrapper>
        ) : (
          <StyledDropdownContainer $variant={variant}>
            <Dropdown
              dropdownId={dropdownId}
              dropdownPlacement="bottom-start"
              clickableComponentWidth="100%"
              onClose={handleCloseRelationPickerDropdown}
              onOpen={handleOpenDropdown}
              dropdownOffset={{
                y: parseInt(theme.spacing[1], 10),
              }}
              clickableComponent={
                <StyledFormSelectContainerWrapper
                  id={triggerId}
                  $variant={variant}
                  hasOutline={
                    !hasFullFormFieldBorder({
                      hasRightElement,
                      variant,
                    })
                  }
                  tabIndex={0}
                  onKeyDown={handleTriggerKeyDown}
                  onFocus={(event) =>
                    setIsTriggerFocused(
                      event.target === event.currentTarget &&
                        event.currentTarget.matches(':focus-visible'),
                    )
                  }
                  onBlur={() => setIsTriggerFocused(false)}
                >
                  <FormFieldInputInnerContainer
                    formFieldInputInstanceId={componentId}
                    hasRightElement={hasRightElement}
                    isFocused={isTriggerFocused}
                    hoverable
                    preventFocusStackUpdate={true}
                    variant={variant}
                  >
                    <FormSingleRecordFieldChip
                      draftValue={draftValue}
                      selectedRecord={selectedRecord}
                      objectNameSingular={resolvedObjectNameSingular}
                      onRemove={handleUnlinkVariable}
                      disabled={disabled}
                      variant={variant}
                    />
                    <StyledIconButton $variant={variant}>
                      <IconChevronDown
                        size={theme.icon.size.md}
                        color={
                          variant === 'transparent'
                            ? theme.font.color.tertiary
                            : theme.font.color.light
                        }
                      />
                    </StyledIconButton>
                  </FormFieldInputInnerContainer>
                </StyledFormSelectContainerWrapper>
              }
              dropdownComponents={
                <SingleRecordPicker
                  focusId={dropdownId}
                  componentInstanceId={dropdownId}
                  EmptyIcon={IconForbid}
                  emptyLabel={t`No record`}
                  onCancel={() => closeDropdown(dropdownId)}
                  onCreate={
                    isDefined(onCreate) ? handleCreateRecord : undefined
                  }
                  onMorphItemSelected={handleMorphItemSelected}
                  objectNameSingulars={objectNameSingulars}
                  recordPickerInstanceId={dropdownId}
                  dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
                />
              }
            />
          </StyledDropdownContainer>
        )}
        {isDefined(VariablePicker) && !disabled && (
          <StyledVariablePickerContainer>
            <VariablePicker
              instanceId={variablesDropdownId}
              disabled={disabled}
              onVariableSelect={handleVariableTagInsert}
              shouldDisplayRecordObjects={true}
              shouldDisplayRecordFields={
                shouldDisplayRecordFieldsInVariablePicker
              }
              objectNameSingularsToSelect={objectNameSingulars}
            />
          </StyledVariablePickerContainer>
        )}
      </FormFieldInputRowContainer>
    </FormFieldInputContainer>
  );
};
