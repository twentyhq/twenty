import { isDDLLockedState } from '@/client-config/states/isDDLLockedState';
import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { useUpdateOneObjectMetadataItem } from '@/object-metadata/hooks/useUpdateOneObjectMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { getActiveFieldMetadataItems } from '@/object-metadata/utils/getActiveFieldMetadataItems';
import { objectMetadataItemSchema } from '@/object-metadata/validation-schemas/objectMetadataItemSchema';
import { isObjectMetadataReadOnly } from '@/object-record/read-only/utils/isObjectMetadataReadOnly';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { SETTINGS_ROW_CONTROL_WIDTH } from '@/settings/constants/SettingsRowControlWidth';
import { Select } from '@/ui/input/components/Select';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { SettingsPath } from 'twenty-shared/types';
import {
  getSettingsPath,
  isImageIdentifierFieldMetadataType,
  isLabelIdentifierFieldMetadataTypes,
  isSearchableFieldType,
} from 'twenty-shared/utils';
import { IconCircleOff, IconPhoto, IconPlus, IconTag } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { type SelectOption } from 'twenty-ui/primitives/input';
import { Card } from 'twenty-ui/primitives/surfaces';
import { type z } from 'zod';
import { useLingui } from '@lingui/react/macro';

export const settingsDataModelObjectIdentifiersFormSchema =
  objectMetadataItemSchema.pick({
    labelIdentifierFieldMetadataId: true,
    imageIdentifierFieldMetadataId: true,
  });

export type SettingsDataModelObjectIdentifiersFormValues = z.infer<
  typeof settingsDataModelObjectIdentifiersFormSchema
>;
export type SettingsDataModelObjectIdentifiers =
  keyof SettingsDataModelObjectIdentifiersFormValues;
type SettingsDataModelObjectIdentifiersFormProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
};
const LABEL_IDENTIFIER_FIELD_METADATA_ID: SettingsDataModelObjectIdentifiers =
  'labelIdentifierFieldMetadataId';
const IMAGE_IDENTIFIER_FIELD_METADATA_ID: SettingsDataModelObjectIdentifiers =
  'imageIdentifierFieldMetadataId';

export const SettingsDataModelObjectIdentifiersForm = ({
  objectMetadataItem,
}: SettingsDataModelObjectIdentifiersFormProps) => {
  const { t } = useLingui();
  const isDDLLocked = useAtomStateValue(isDDLLockedState);

  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const isCustomObject = getIsMetadataItemCustom(objectMetadataItem);

  const readonly =
    isObjectMetadataReadOnly({
      objectMetadataItem,
    }) || isDDLLocked;
  const formConfig = useForm<SettingsDataModelObjectIdentifiersFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(settingsDataModelObjectIdentifiersFormSchema),
  });
  const { updateOneObjectMetadataItem } = useUpdateOneObjectMetadataItem();

  const handleSave = async (
    formValues: SettingsDataModelObjectIdentifiersFormValues,
  ) => {
    const {
      labelIdentifierFieldMetadataId: _labelIdentifierFieldMetadataId,
      ...payloadWithoutLabelIdentifier
    } = formValues;

    const updatePayload = isCustomObject
      ? formValues
      : payloadWithoutLabelIdentifier;

    const result = await updateOneObjectMetadataItem({
      idToUpdate: objectMetadataItem.id,
      updatePayload,
    });

    if (result.status === 'successful') {
      formConfig.reset(undefined, { keepValues: true });
    }
  };

  const { getIcon } = useIcons();

  const mapFieldToSelectOption = (
    fieldMetadataItem: FieldMetadataItem,
  ): SelectOption<string | null> => ({
    Icon: getIcon(fieldMetadataItem.icon),
    label: fieldMetadataItem.label,
    value: fieldMetadataItem.id,
  });

  const labelIdentifierFieldOptions = getActiveFieldMetadataItems(
    objectMetadataItem,
  )
    .filter(
      ({ id, type }) =>
        (isLabelIdentifierFieldMetadataTypes(type) &&
          isSearchableFieldType(type)) ||
        objectMetadataItem.labelIdentifierFieldMetadataId === id,
    )
    .map(mapFieldToSelectOption);

  const emptyOption: SelectOption<string | null> = {
    Icon: IconCircleOff,
    label: t`None`,
    value: null,
  };

  const imageIdentifierFieldOptions = [
    emptyOption,
    ...getActiveFieldMetadataItems(objectMetadataItem)
      .filter(
        ({ id, type }) =>
          isImageIdentifierFieldMetadataType(type) ||
          objectMetadataItem.imageIdentifierFieldMetadataId === id,
      )
      .map(mapFieldToSelectOption),
  ];

  const navigate = useNavigate();

  return (
    <StyledSettingsSelectGroup controlWidth={SETTINGS_ROW_CONTROL_WIDTH}>
      <Card.Root>
        {[
          {
            label: t`Record label`,
            description: t`Field shown as the name of each record`,
            Icon: IconTag,
            fieldName: LABEL_IDENTIFIER_FIELD_METADATA_ID,
            options: labelIdentifierFieldOptions,
            defaultValue: objectMetadataItem.labelIdentifierFieldMetadataId,
            disabled: !isCustomObject || readonly,
          },
          {
            label: t`Record image`,
            description: t`Field shown as the picture of each record`,
            Icon: IconPhoto,
            fieldName: IMAGE_IDENTIFIER_FIELD_METADATA_ID,
            options: imageIdentifierFieldOptions,
            defaultValue: objectMetadataItem.imageIdentifierFieldMetadataId,
            disabled: readonly,
          },
        ].map(
          (
            {
              fieldName,
              label,
              description,
              Icon,
              options,
              defaultValue,
              disabled,
            },
            index,
          ) => (
            <SettingsOptionCardContentSelect
              key={fieldName}
              Icon={Icon}
              title={label}
              description={description}
              divider={index === 0}
            >
              <Controller
                key={fieldName}
                name={fieldName}
                control={formConfig.control}
                defaultValue={defaultValue}
                render={({ field: { onChange, value } }) => (
                  <Select
                    ariaLabel={label}
                    dropdownWidthAuto
                    fullWidth
                    selectSizeVariant="small"
                    dropdownId={`${fieldName}-select`}
                    emptyOption={emptyOption}
                    options={options}
                    value={value}
                    withSearchInput={label === t`Record label`}
                    disabled={disabled}
                    callToActionButton={
                      label === t`Record label`
                        ? {
                            text: t`Create Text Field`,
                            Icon: IconPlus,
                            onClick: () => {
                              navigate(
                                getSettingsPath(
                                  SettingsPath.ObjectNewFieldConfigure,
                                  {
                                    objectNamePlural:
                                      objectMetadataItem.namePlural,
                                  },
                                ),
                              );
                            },
                          }
                        : undefined
                    }
                    onChange={(newValue) => {
                      onChange(newValue);
                      formConfig.handleSubmit(handleSave)();
                    }}
                  />
                )}
              />
            </SettingsOptionCardContentSelect>
          ),
        )}
      </Card.Root>
    </StyledSettingsSelectGroup>
  );
};
