import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import {
  FieldMetadataType,
  type FieldMetadataCategoryOption,
} from 'twenty-shared/types';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';
import { LightButton } from 'twenty-ui/components/input';
import { IconPlus, IconTag } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';

import { useFieldMetadataItemById } from '@/object-metadata/hooks/useFieldMetadataItemById';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SettingsDataModelFieldCategoryFormOptionRow } from '@/settings/data-model/fields/forms/categories/components/SettingsDataModelFieldCategoryFormOptionRow';
import { generateNewCategory } from '@/settings/data-model/fields/forms/categories/utils/generateNewCategory';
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
  defaultCategories: { label: string; icon: string }[],
) =>
  defaultCategories.reduce<FieldMetadataCategoryOption[]>(
    (categories, { label, icon }) => [
      ...categories,
      generateNewCategory({ categories, label, icon }),
    ],
    [],
  );

const withSequentialPositions = (categories: FieldMetadataCategoryOption[]) =>
  categories.map((category, position) => ({ ...category, position }));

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
  const [categoriesBeforeDisabling, setCategoriesBeforeDisabling] =
    useState<FieldMetadataCategoryOption[]>();

  const isPhonesField = fieldType === FieldMetadataType.PHONES;

  const savedSettings = fieldMetadataItem?.settings;
  const savedCategories: FieldMetadataCategoryOption[] =
    isDefined(savedSettings) && 'categories' in savedSettings
      ? (savedSettings.categories ?? [])
      : [];
  const savedCategoryIds = new Set(
    savedCategories.map((category) => category.id),
  );

  const description = isPhonesField
    ? t`Let users pick a category for each phone number, e.g. Mobile or Work`
    : t`Let users pick a category for each email address, e.g. Work or Personal`;

  const getDefaultCategories = () =>
    buildCategories(
      isPhonesField
        ? [
            { label: t`Mobile`, icon: 'IconDeviceMobile' },
            { label: t`Work`, icon: 'IconBriefcase' },
            { label: t`Home`, icon: 'IconHome' },
          ]
        : [
            { label: t`Work`, icon: 'IconBriefcase' },
            { label: t`Personal`, icon: 'IconUser' },
          ],
    );

  return (
    <Controller
      name="settings"
      control={control}
      defaultValue={fieldMetadataItem?.settings ?? {}}
      render={({ field: { value: settings, onChange } }) => {
        const categories: FieldMetadataCategoryOption[] =
          settings?.categories ?? [];
        const isEnabled = isNonEmptyArray(categories);

        const setCategories = (
          nextCategories: FieldMetadataCategoryOption[] | null,
        ) =>
          onChange({
            ...settings,
            categories: isNonEmptyArray(nextCategories)
              ? withSequentialPositions(nextCategories)
              : null,
          });

        const handleAddCategory = () => {
          const newCategory = generateNewCategory({ categories });

          setOptionIdToFocus(newCategory.id);
          setCategories([...categories, newCategory]);
        };

        const handleCategoryChange = (
          nextCategory: FieldMetadataCategoryOption,
        ) =>
          setCategories(
            categories.map((category) =>
              category.id === nextCategory.id ? nextCategory : category,
            ),
          );

        const handleRemoveCategory = (categoryId: string) =>
          setCategories(
            categories.filter((category) => category.id !== categoryId),
          );

        const handleDragEnd = (result: DraggableListDropResult) => {
          if (!isDefined(result.destination)) {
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
              onChange={(checked) => {
                if (!checked) {
                  setCategoriesBeforeDisabling(categories);
                  setCategories(null);

                  return;
                }

                setCategories(
                  categoriesBeforeDisabling ??
                    (isNonEmptyArray(savedCategories)
                      ? savedCategories
                      : getDefaultCategories()),
                );
              }}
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
                          <SettingsDataModelFieldCategoryFormOptionRow
                            category={category}
                            isValueLocked={savedCategoryIds.has(category.id)}
                            isNewRow={category.id === optionIdToFocus}
                            disabled={disabled}
                            onChange={handleCategoryChange}
                            onRemove={
                              disabled
                                ? undefined
                                : () => handleRemoveCategory(category.id)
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
