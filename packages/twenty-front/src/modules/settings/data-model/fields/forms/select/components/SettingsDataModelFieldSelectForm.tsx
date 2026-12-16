import { styled } from '@linaria/react';
import { type DraggableListDropResult } from '@/ui/layout/draggable-list/types/DraggableListDropResult';
import { Controller, useFormContext } from 'react-hook-form';
import { z } from 'zod';

import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { selectOptionsSchema } from '@/object-metadata/validation-schemas/selectOptionsSchema';
import { multiSelectFieldDefaultValueSchema } from '@/object-record/record-field/ui/validation-schemas/multiSelectFieldDefaultValueSchema';
import { selectFieldDefaultValueSchema } from '@/object-record/record-field/ui/validation-schemas/selectFieldDefaultValueSchema';
import { useSelectSettingsFormInitialValues } from '@/settings/data-model/fields/forms/select/hooks/useSelectSettingsFormInitialValues';
import { convertBulkTextToOptions } from '@/settings/data-model/fields/forms/select/utils/convertBulkTextToOptions';
import { convertOptionsToBulkText } from '@/settings/data-model/fields/forms/select/utils/convertOptionsToBulkText';
import { generateNewSelectOption } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOption';
import { generateNewSelectOptionsFromLabels } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOptionsFromLabels';
import { getSelectOptionInputId } from '@/settings/data-model/fields/forms/select/utils/getSelectOptionInputId';
import { SELECT_OPTION_API_VALUE_COLUMN_WIDTH } from '@/settings/data-model/fields/forms/select/constants/SelectOptionApiValueColumnWidth';
import { SELECT_OPTION_ROW_LEADING_WIDTH } from '@/settings/data-model/fields/forms/select/constants/SelectOptionRowLeadingWidth';
import { type SelectOptionInputColumn } from '@/settings/data-model/fields/forms/select/types/SelectOptionInputColumn';
import { clearSelectOptionsKeepingApplicationOnes } from '@/settings/data-model/fields/forms/select/utils/clearSelectOptionsKeepingApplicationOnes';
import { getApplicationSelectOptionIds } from '@/settings/data-model/fields/forms/select/utils/getApplicationSelectOptionIds';
import { keepDefaultSelectOptionsActive } from '@/settings/data-model/fields/forms/select/utils/keepDefaultSelectOptionsActive';
import { setSelectOptionIsActive } from '@/settings/data-model/fields/forms/select/utils/setSelectOptionIsActive';
import { splitSelectOptionsByIsActive } from '@/settings/data-model/fields/forms/select/utils/splitSelectOptionsByIsActive';
import { isSelectOptionDefaultValue } from '@/settings/data-model/utils/isSelectOptionDefaultValue';
import { DraggableItem } from '@/ui/layout/draggable-list/components/DraggableItem';
import { DraggableList } from '@/ui/layout/draggable-list/components/DraggableList';
import { FieldMetadataType } from '~/generated-metadata/graphql';
import { moveArrayItem } from '~/utils/array/moveArrayItem';
import { applySimpleQuotesToString } from '~/utils/string/applySimpleQuotesToString';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { useFieldMetadataItemById } from '@/object-metadata/hooks/useFieldMetadataItemById';
import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { TextArea } from '@/ui/input/components/TextArea';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';
import { LightButton, LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconApi,
  IconDotsVertical,
  IconPencil,
  IconPlus,
  IconTrash,
} from 'twenty-ui/icon';

import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { SettingsDataModelFieldSelectFormOptionRow } from './SettingsDataModelFieldSelectFormOptionRow';
import { useLingui } from '@lingui/react/macro';

export const settingsDataModelFieldSelectFormSchema = z.object({
  defaultValue: selectFieldDefaultValueSchema(),
  options: selectOptionsSchema,
});

export const settingsDataModelFieldMultiSelectFormSchema = z.object({
  defaultValue: multiSelectFieldDefaultValueSchema(),
  options: selectOptionsSchema,
});

export type SettingsDataModelFieldSelectFormValues = z.infer<
  | typeof settingsDataModelFieldSelectFormSchema
  | typeof settingsDataModelFieldMultiSelectFormSchema
>;

type SettingsDataModelFieldSelectFormProps = {
  fieldType: FieldMetadataType.SELECT | FieldMetadataType.MULTI_SELECT;
  existingFieldMetadataId: string;
  disabled?: boolean;
};

const StyledOptionsHeaderContainer = styled.div`
  align-items: center;
  color: ${themeCssVariables.font.color.light};
  display: flex;
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[1]};
  width: 100%;
`;

const StyledLeadingSpacer = styled.div`
  flex-shrink: 0;
  width: ${SELECT_OPTION_ROW_LEADING_WIDTH};
`;

const StyledApiValueLabel = styled.span`
  display: block;
  white-space: nowrap;
  width: calc(
    ${SELECT_OPTION_API_VALUE_COLUMN_WIDTH} + ${themeCssVariables.spacing[2]}
  );
`;

const StyledOptionLabel = styled.div`
  flex: 2 1 0;
  min-width: 0;
`;

const StyledDescriptionLabel = styled.div`
  flex: 3 1 0;
  margin-left: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

const StyledBulkOptionsLabel = styled.div`
  flex: 1;
`;

const StyledOptionsDropdownContainer = styled.span`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  margin-left: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[6]};
  min-width: ${themeCssVariables.spacing[6]};
`;

const StyledCardContent = styled(Card.Content)`
  padding: ${themeCssVariables.spacing[3]};
`;

const StyledFooter = styled(Card.Footer)`
  background-color: ${themeCssVariables.background.secondary};
  padding: ${themeCssVariables.spacing[1]};
`;

const StyledOptionRowsContainer = styled.div`
  margin-bottom: calc(-1 * ${themeCssVariables.spacing[1]});
`;

const StyledInactiveOptionsLabel = styled.div`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[1]};
  margin-top: ${themeCssVariables.spacing[3]};
`;

const StyledHelpText = styled.div`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  margin-top: ${themeCssVariables.spacing[1]};
`;

export const SettingsDataModelFieldSelectForm = ({
  existingFieldMetadataId,
  fieldType,
  disabled = false,
}: SettingsDataModelFieldSelectFormProps) => {
  const { t } = useLingui();
  const { initialDefaultValue, initialOptions } =
    useSelectSettingsFormInitialValues({
      fieldMetadataId: existingFieldMetadataId,
    });
  const { fieldMetadataItem } = useFieldMetadataItemById(
    existingFieldMetadataId,
  );
  const isNullable = fieldMetadataItem?.isNullable;
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const applicationOptionIds = getApplicationSelectOptionIds({
    fieldMetadataItem,
    workspaceCustomApplicationId:
      currentWorkspace?.workspaceCustomApplication?.id,
  });

  const [searchParams] = useSearchParams();

  const {
    control,
    setValue: setFormValue,
    watch: watchFormValue,
    getValues,
  } = useFormContext<SettingsDataModelFieldSelectFormValues>();

  const [hasAppliedNewOption, setHasAppliedNewOption] = useState(false);
  const [optionIdToFocus, setOptionIdToFocus] = useState(
    () => splitSelectOptionsByIsActive(initialOptions).activeOptions.at(-1)?.id,
  );
  const [isBulkInputMode, setIsBulkInputMode] = useState(false);
  const [bulkInput, setBulkInput] = useState({ text: '', optionsText: '' });
  const [isApiValuesVisible, setIsApiValuesVisible] = useState(() =>
    initialOptions.some(
      (option) => option.value !== computeOptionValueFromLabel(option.label),
    ),
  );

  const OPTIONS_DROPDOWN_ID =
    'settings-data-model-field-select-options-dropdown';

  useEffect(() => {
    const newOptionValue = searchParams.get('newOption');

    if (isDefined(newOptionValue) && !hasAppliedNewOption) {
      const newOption = generateNewSelectOption(initialOptions, newOptionValue);

      const optionsWithNew = [...initialOptions, newOption];

      setOptionIdToFocus(newOption.id);
      setFormValue('options', optionsWithNew, {
        shouldDirty: true,
        shouldValidate: true,
      });
      setHasAppliedNewOption(true);
    }
  }, [searchParams, hasAppliedNewOption, initialOptions, setFormValue]);

  const handleDragEnd = (
    values: FieldMetadataItemOption[],
    result: DraggableListDropResult,
    onChange: (options: FieldMetadataItemOption[]) => void,
  ) => {
    if (!result.destination) {
      return;
    }

    const { activeOptions, inactiveOptions } =
      splitSelectOptionsByIsActive(values);
    const nextOptions = [
      ...moveArrayItem(activeOptions, {
        fromIndex: result.source.index,
        toIndex: result.destination.index,
      }),
      ...inactiveOptions,
    ].map((option, index) => ({ ...option, position: index }));

    onChange(nextOptions);
  };

  const isOptionDefaultValue = (
    optionValue: FieldMetadataItemOption['value'],
  ) =>
    isSelectOptionDefaultValue(optionValue, {
      type: fieldType,
      defaultValue: watchFormValue('defaultValue'),
    });

  const handleSetOptionAsDefault = (
    optionValue: FieldMetadataItemOption['value'],
  ) => {
    if (isOptionDefaultValue(optionValue)) {
      return;
    }

    if (fieldType === FieldMetadataType.SELECT) {
      setFormValue('defaultValue', applySimpleQuotesToString(optionValue), {
        shouldDirty: true,
      });
      return;
    }

    const previousDefaultValue = getValues('defaultValue');

    if (
      fieldType === FieldMetadataType.MULTI_SELECT &&
      (Array.isArray(previousDefaultValue) || previousDefaultValue === null)
    ) {
      setFormValue(
        'defaultValue',
        [
          ...(previousDefaultValue ?? []),
          applySimpleQuotesToString(optionValue),
        ],
        { shouldDirty: true },
      );
    }
  };

  const handleRemoveOptionAsDefault = (
    optionValue: FieldMetadataItemOption['value'],
  ) => {
    if (!isOptionDefaultValue(optionValue)) {
      return;
    }

    if (fieldType === FieldMetadataType.SELECT) {
      setFormValue('defaultValue', null, { shouldDirty: true });
      return;
    }

    const previousDefaultValue = getValues('defaultValue');

    if (
      fieldType === FieldMetadataType.MULTI_SELECT &&
      (Array.isArray(previousDefaultValue) || previousDefaultValue === null)
    ) {
      const nextDefaultValue = previousDefaultValue?.filter(
        (value) => value !== applySimpleQuotesToString(optionValue),
      );
      setFormValue(
        'defaultValue',
        nextDefaultValue?.length ? nextDefaultValue : null,
        { shouldDirty: true },
      );
    }
  };

  const addNewOption = () => {
    const currentOptions = getValues('options');
    const { activeOptions, inactiveOptions } =
      splitSelectOptionsByIsActive(currentOptions);
    const newOption = generateNewSelectOption(currentOptions);

    setOptionIdToFocus(newOption.id);
    setFormValue(
      'options',
      [...activeOptions, newOption, ...inactiveOptions].map(
        (option, position) => ({ ...option, position }),
      ),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const handleRemoveOption = (optionId: string) => {
    if (disabled) {
      return;
    }

    setFormValue(
      'options',
      getValues('options')
        .filter((option) => option.id !== optionId)
        .map((option, position) => ({ ...option, position })),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const focusOptionInput = ({
    optionId,
    column,
  }: {
    optionId: string;
    column: SelectOptionInputColumn;
  }) => {
    document
      .getElementById(getSelectOptionInputId({ optionId, column }))
      ?.focus();
  };

  const handleMoveFocus = ({
    optionId,
    direction,
    column,
  }: {
    optionId: string;
    direction: 'previous' | 'next';
    column: SelectOptionInputColumn;
  }) => {
    const { activeOptions } = splitSelectOptionsByIsActive(
      getValues('options'),
    );
    const optionIndex = activeOptions.findIndex(({ id }) => id === optionId);
    const optionToFocus =
      activeOptions[
        direction === 'previous' ? optionIndex - 1 : optionIndex + 1
      ];

    if (optionIndex !== -1 && isDefined(optionToFocus)) {
      focusOptionInput({ optionId: optionToFocus.id, column });
    }
  };

  const handleEmptyLabelBackspace = (optionId: string) => {
    if (disabled) {
      return;
    }

    const { activeOptions } = splitSelectOptionsByIsActive(
      getValues('options'),
    );
    const optionIndex = activeOptions.findIndex(({ id }) => id === optionId);
    const optionToFocus =
      activeOptions[optionIndex - 1] ?? activeOptions[optionIndex + 1];

    if (isDefined(optionToFocus)) {
      focusOptionInput({ optionId: optionToFocus.id, column: 'label' });
    }

    handleRemoveOption(optionId);
  };

  const handleLabelsPaste = ({
    optionId,
    labels,
  }: {
    optionId: string;
    labels: string[];
  }) => {
    if (disabled) {
      return;
    }

    const currentOptions = getValues('options');
    const newOptions = generateNewSelectOptionsFromLabels({
      options: currentOptions,
      labels,
    });
    const lastNewOption = newOptions.at(-1);

    if (!isDefined(lastNewOption)) {
      return;
    }

    const { activeOptions, inactiveOptions } =
      splitSelectOptionsByIsActive(currentOptions);
    const insertionIndex =
      activeOptions.findIndex(({ id }) => id === optionId) + 1;

    setOptionIdToFocus(lastNewOption.id);
    setFormValue(
      'options',
      [
        ...activeOptions.slice(0, insertionIndex),
        ...newOptions,
        ...activeOptions.slice(insertionIndex),
        ...inactiveOptions,
      ].map((option, position) => ({ ...option, position })),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const handleSetOptionIsActive = ({
    optionId,
    isActive,
  }: {
    optionId: string;
    isActive: boolean;
  }) => {
    if (disabled) {
      return;
    }

    setFormValue(
      'options',
      setSelectOptionIsActive({
        options: getValues('options'),
        optionId,
        isActive,
      }),
      { shouldDirty: true, shouldValidate: true },
    );
  };

  return (
    <>
      <Controller
        name="defaultValue"
        control={control}
        defaultValue={initialDefaultValue}
        render={() => <></>}
      />
      <Controller
        name="options"
        control={control}
        defaultValue={initialOptions}
        render={({ field: { onChange, value: options } }) => {
          const { activeOptions, inactiveOptions } =
            splitSelectOptionsByIsActive(options);
          const optionsText = convertOptionsToBulkText(options);

          return (
            <>
              <StyledCardContent>
                <StyledOptionsHeaderContainer>
                  {isBulkInputMode ? (
                    <StyledBulkOptionsLabel>{t`Options`}</StyledBulkOptionsLabel>
                  ) : (
                    <>
                      <StyledLeadingSpacer />
                      <Collapsible.Root open={isApiValuesVisible}>
                        <Collapsible.Panel
                          dimension="width"
                          containAnimation={false}
                        >
                          <StyledApiValueLabel>{t`API value`}</StyledApiValueLabel>
                        </Collapsible.Panel>
                      </Collapsible.Root>
                      <StyledOptionLabel>{t`Option`}</StyledOptionLabel>
                      <StyledDescriptionLabel>{t`Description`}</StyledDescriptionLabel>
                    </>
                  )}
                  <StyledOptionsDropdownContainer>
                    {!disabled && (
                      <DropdownRoot
                        dropdownId={OPTIONS_DROPDOWN_ID}
                        type="menu"
                      >
                        <Dropdown.Trigger
                          render={
                            <LightIconButton
                              emphasis="subtle"
                              aria-label={t`More options`}
                            >
                              <IconDotsVertical />
                            </LightIconButton>
                          }
                        />
                        <DropdownContent
                          width={GenericDropdownContentWidth.Narrow}
                          align="end"
                        >
                          <Dropdown.Section>
                            <Dropdown.ActionItem
                              startIcon={<IconPencil />}
                              onClick={() => {
                                if (!isBulkInputMode) {
                                  setBulkInput({
                                    text: optionsText,
                                    optionsText,
                                  });
                                }
                                setIsBulkInputMode(
                                  (currentInputMode) => !currentInputMode,
                                );
                              }}
                            >
                              {isBulkInputMode ? t`Single edit` : t`Bulk edit`}
                            </Dropdown.ActionItem>
                            {!isBulkInputMode && (
                              <Dropdown.ActionItem
                                startIcon={<IconApi />}
                                onClick={() =>
                                  setIsApiValuesVisible(
                                    (currentIsApiValuesVisible) =>
                                      !currentIsApiValuesVisible,
                                  )
                                }
                              >
                                {isApiValuesVisible
                                  ? t`Hide API values`
                                  : t`Show API values`}
                              </Dropdown.ActionItem>
                            )}
                            <Dropdown.ActionItem
                              color="danger"
                              startIcon={<IconTrash />}
                              onClick={() =>
                                onChange(
                                  clearSelectOptionsKeepingApplicationOnes({
                                    options,
                                    applicationOptionIds,
                                    isDefaultOptionValue: isOptionDefaultValue,
                                  }),
                                )
                              }
                            >{t`Remove all`}</Dropdown.ActionItem>
                          </Dropdown.Section>
                        </DropdownContent>
                      </DropdownRoot>
                    )}
                  </StyledOptionsDropdownContainer>
                </StyledOptionsHeaderContainer>

                {isBulkInputMode ? (
                  <>
                    <TextArea
                      textAreaId="bulk-options-input"
                      placeholder={t`Enter one option per line`}
                      value={
                        bulkInput.optionsText === optionsText
                          ? bulkInput.text
                          : optionsText
                      }
                      onChange={(nextOptionAsText) => {
                        if (disabled) {
                          return;
                        }

                        const nextOptions = keepDefaultSelectOptionsActive({
                          options: convertBulkTextToOptions({
                            text: nextOptionAsText,
                            currentOptions: options,
                            nonRemovableOptionIds: applicationOptionIds,
                          }),
                          isDefaultOptionValue: isOptionDefaultValue,
                        });

                        onChange(nextOptions);
                        setBulkInput({
                          text: nextOptionAsText,
                          optionsText: convertOptionsToBulkText(nextOptions),
                        });
                      }}
                      minRows={5}
                      maxRows={15}
                      disabled={disabled}
                    />
                    <StyledHelpText>
                      {applicationOptionIds.size > 0
                        ? t`Enter one option per line. Each line will become a new option. Options that come with the field are deactivated when their line is removed.`
                        : t`Enter one option per line. Each line will become a new option.`}
                    </StyledHelpText>
                  </>
                ) : (
                  <StyledOptionRowsContainer>
                    <DraggableList
                      onDragEnd={(result) =>
                        !disabled
                          ? handleDragEnd(options, result, onChange)
                          : undefined
                      }
                      draggableItems={
                        <>
                          {activeOptions.map((option, index) => (
                            <DraggableItem
                              key={option.id}
                              draggableId={option.id}
                              index={index}
                              itemComponent={
                                <SettingsDataModelFieldSelectFormOptionRow
                                  key={option.id}
                                  option={option}
                                  isNewRow={option.id === optionIdToFocus}
                                  isApiValueVisible={isApiValuesVisible}
                                  isApiValueReadOnly={applicationOptionIds.has(
                                    option.id,
                                  )}
                                  onChange={(nextOption) => {
                                    if (disabled) {
                                      return;
                                    }
                                    onChange(
                                      options.map((currentOption) =>
                                        currentOption.id === option.id
                                          ? nextOption
                                          : currentOption,
                                      ),
                                    );

                                    if (
                                      nextOption.value !== option.value &&
                                      isOptionDefaultValue(option.value)
                                    ) {
                                      handleRemoveOptionAsDefault(option.value);
                                      handleSetOptionAsDefault(
                                        nextOption.value,
                                      );
                                    }
                                  }}
                                  onRemove={
                                    applicationOptionIds.has(option.id)
                                      ? undefined
                                      : () => handleRemoveOption(option.id)
                                  }
                                  onDeactivate={() =>
                                    handleSetOptionIsActive({
                                      optionId: option.id,
                                      isActive: false,
                                    })
                                  }
                                  isDefault={isOptionDefaultValue(option.value)}
                                  fieldIsNullable={isNullable ?? false}
                                  onSetAsDefault={() => {
                                    if (disabled) {
                                      return;
                                    }
                                    handleSetOptionAsDefault(option.value);
                                  }}
                                  onRemoveAsDefault={() => {
                                    if (disabled) {
                                      return;
                                    }
                                    handleRemoveOptionAsDefault(option.value);
                                  }}
                                  onInputEnter={() => {
                                    if (disabled) {
                                      return;
                                    }
                                    addNewOption();
                                  }}
                                  onEmptyLabelBackspace={
                                    applicationOptionIds.has(option.id)
                                      ? undefined
                                      : () =>
                                          handleEmptyLabelBackspace(option.id)
                                  }
                                  onLabelsPaste={(labels) =>
                                    handleLabelsPaste({
                                      optionId: option.id,
                                      labels,
                                    })
                                  }
                                  onMoveFocus={({ direction, column }) =>
                                    handleMoveFocus({
                                      optionId: option.id,
                                      direction,
                                      column,
                                    })
                                  }
                                />
                              }
                            />
                          ))}
                        </>
                      }
                    />
                    {inactiveOptions.length > 0 && (
                      <>
                        <StyledInactiveOptionsLabel>{t`Inactive`}</StyledInactiveOptionsLabel>
                        {inactiveOptions.map((option) => (
                          <SettingsDataModelFieldSelectFormOptionRow
                            key={option.id}
                            option={option}
                            isApiValueVisible={isApiValuesVisible}
                            isApiValueReadOnly
                            onChange={() => undefined}
                            onRemove={
                              applicationOptionIds.has(option.id)
                                ? undefined
                                : () => handleRemoveOption(option.id)
                            }
                            onActivate={() =>
                              handleSetOptionIsActive({
                                optionId: option.id,
                                isActive: true,
                              })
                            }
                          />
                        ))}
                      </>
                    )}
                  </StyledOptionRowsContainer>
                )}
              </StyledCardContent>
              {!disabled && !isBulkInputMode && (
                <StyledFooter>
                  <LightButton
                    startIcon={<IconPlus />}
                    fullWidth
                    onClick={addNewOption}
                  >{t`Add option`}</LightButton>
                </StyledFooter>
              )}
            </>
          );
        }}
      />
    </>
  );
};
