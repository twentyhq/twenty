import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { FieldMetadataType } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { LightButton } from 'twenty-ui/components/input';
import { IconPlus, IconTag } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { type ThemeColor, themeCssVariables } from 'twenty-ui/theme';

import { useFieldMetadataItemById } from '@/object-metadata/hooks/useFieldMetadataItemById';
import { type FieldMetadataItemOption } from '@/object-metadata/types/FieldMetadataItem';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsDataModelFieldSelectFormOptionRow } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectFormOptionRow';
import { generateNewSelectOption } from '@/settings/data-model/fields/forms/select/utils/generateNewSelectOption';
import { type SettingsDataModelFieldCategoriesFormValues } from '@/settings/data-model/fields/forms/utils/settingsDataModelFieldCategoriesSchema';
import { DraggableItem } from '@/ui/layout/draggable-list/components/DraggableItem';
import { DraggableList } from '@/ui/layout/draggable-list/components/DraggableList';
import { type DraggableListDropResult } from '@/ui/layout/draggable-list/types/DraggableListDropResult';
import { moveArrayItem } from '~/utils/array/moveArrayItem';

const StyledOptionsLabel = styled.div`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing['1.5']};
  margin-top: ${themeCssVariables.spacing[1]};
`;

const StyledFooter = styled(Card.Footer)`
  background-color: ${themeCssVariables.background.secondary};
  padding: ${themeCssVariables.spacing[1]};
`;

type SettingsDataModelFieldCategoriesFormProps = {
  disabled?: boolean;
  existingFieldMetadataId: string;
  fieldType: FieldMetadataType.PHONES | FieldMetadataType.EMAILS;
};

const buildCategories = (
  defaultCategories: { label: string; color: ThemeColor }[],
) =>
  defaultCategories.reduce<FieldMetadataItemOption[]>(
    (categories, { label, color }) => [
      ...categories,
      { ...generateNewSelectOption(categories, label), color },
    ],
    [],
  );

const withSequentialPositions = (options: FieldMetadataItemOption[]) =>
  options.map((option, position) => ({ ...option, position }));

export const SettingsDataModelFieldCategoriesForm = ({
  disabled,
  existingFieldMetadataId,
  fieldType,
}: SettingsDataModelFieldCategoriesFormProps) => {
  const { t } = useLingui();
  const { control } =
    useFormContext<SettingsDataModelFieldCategoriesFormValues>();
  const { fieldMetadataItem } = useFieldMetadataItemById(
    existingFieldMetadataId,
  );
  const [optionIdToFocus, setOptionIdToFocus] = useState<string>();

  const isPhonesField = fieldType === FieldMetadataType.PHONES;

  const description = isPhonesField
    ? t`Let users pick a category for each phone number, e.g. Mobile or Work`
    : t`Let users pick a category for each email address, e.g. Work or Personal`;

  const getDefaultCategories = () =>
    buildCategories(
      isPhonesField
        ? [
            { label: t`Mobile`, color: 'blue' },
            { label: t`Work`, color: 'green' },
            { label: t`Home`, color: 'orange' },
          ]
        : [
            { label: t`Work`, color: 'green' },
            { label: t`Personal`, color: 'purple' },
          ],
    );

  return (
    <Controller
      name="settings"
      control={control}
      defaultValue={fieldMetadataItem?.settings ?? {}}
      render={({ field: { value: settings, onChange } }) => {
        const categories: FieldMetadataItemOption[] =
          settings?.categories ?? [];
        const isEnabled = isNonEmptyArray(categories);

        const setCategories = (
          nextCategories: FieldMetadataItemOption[] | null,
        ) =>
          onChange({
            ...settings,
            categories: isNonEmptyArray(nextCategories)
              ? withSequentialPositions(nextCategories)
              : null,
          });

        const handleAddCategory = () => {
          const newCategory = generateNewSelectOption(categories);

          setOptionIdToFocus(newCategory.id);
          setCategories([...categories, newCategory]);
        };

        const handleDragEnd = (result: DraggableListDropResult) => {
          if (!result.destination) {
            return;
          }

          setCategories(
            moveArrayItem(categories, {
              fromIndex: result.source.index,
              toIndex: result.destination.index,
            }),
          );
        };

        return (
          <>
            <SettingsOptionCardContentSwitch
              Icon={IconTag}
              title={t`Categories`}
              description={description}
              checked={isEnabled}
              disabled={disabled}
              divider={isEnabled}
              onChange={(checked) =>
                setCategories(checked ? getDefaultCategories() : null)
              }
            />
            {isEnabled && (
              <>
                <Card.Content>
                  <StyledOptionsLabel>{t`Options`}</StyledOptionsLabel>
                  <DraggableList
                    onDragEnd={disabled ? () => undefined : handleDragEnd}
                    draggableItems={categories.map((category, index) => (
                      <DraggableItem
                        key={category.id}
                        draggableId={category.id}
                        index={index}
                        itemComponent={
                          <SettingsDataModelFieldSelectFormOptionRow
                            option={category}
                            isNewRow={category.id === optionIdToFocus}
                            isApiValueVisible={false}
                            onChange={(nextCategory) =>
                              setCategories(
                                categories.map((currentCategory) =>
                                  currentCategory.id === category.id
                                    ? nextCategory
                                    : currentCategory,
                                ),
                              )
                            }
                            onRemove={
                              disabled
                                ? undefined
                                : () =>
                                    setCategories(
                                      categories.filter(
                                        (currentCategory) =>
                                          currentCategory.id !== category.id,
                                      ),
                                    )
                            }
                            onInputEnter={
                              disabled ? undefined : handleAddCategory
                            }
                          />
                        }
                      />
                    ))}
                  />
                </Card.Content>
                {!disabled && (
                  <StyledFooter>
                    <LightButton
                      startIcon={<IconPlus />}
                      fullWidth
                      onClick={handleAddCategory}
                    >{t`Add option`}</LightButton>
                  </StyledFooter>
                )}
              </>
            )}
          </>
        );
      }}
    />
  );
};
