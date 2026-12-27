import { useGetIsMetadataItemCustom } from '@/object-metadata/hooks/useGetIsMetadataItemCustom';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { getObjectColorWithFallback } from '@/object-metadata/utils/getObjectColorWithFallback';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SETTINGS_OBJECT_FORM_DEFINITION } from '@/settings/data-model/objects/forms/constants/SettingsObjectFormDefinition';
import { useFillObjectNamesFromLabels } from '@/settings/data-model/objects/forms/hooks/useFillObjectNamesFromLabels';
import { OBJECT_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/ObjectNameMaximumLength';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TextArea } from '@/ui/input/components/TextArea';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { plural } from 'pluralize';
import { Controller, useFormContext } from 'react-hook-form';
import { SettingsPath } from 'twenty-shared/types';
import { capitalize, isDefined } from 'twenty-shared/utils';
import { InlineBanner } from 'twenty-ui/components/feedback';
import { IconLink } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

type SettingsDataModelObjectAboutFormProps = {
  disableEdition?: boolean;
  objectMetadataItem?: EnrichedObjectMetadataItem;
  onNewDirtyField?: () => void;
  conflictingObjectMetadataItem?: EnrichedObjectMetadataItem;
};

const StyledInputsContainer = styled.div`
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  margin-bottom: ${themeCssVariables.spacing[2]};
  width: 100%;
`;

const StyledInputContainer = styled.div`
  display: flex;
  flex-direction: column;
`;

const StyledApiSettingsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  padding-top: ${themeCssVariables.spacing[4]};
  width: 100%;
`;

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

export const SettingsDataModelObjectAboutForm = ({
  disableEdition = false,
  onNewDirtyField,
  objectMetadataItem,
  conflictingObjectMetadataItem,
}: SettingsDataModelObjectAboutFormProps) => {
  const { control, watch, setValue } =
    useFormContext<SettingsDataModelObjectAboutFormValues>();
  const { t } = useLingui();
  const navigateSettings = useNavigateSettings();
  const getIsMetadataItemCustom = useGetIsMetadataItemCustom();
  const { fillObjectNamesFromLabels } = useFillObjectNamesFromLabels();

  const isLabelSyncedWithName = watch('isLabelSyncedWithName') ?? true;
  const labelSingular = watch('labelSingular');
  const isStandardObject =
    isDefined(objectMetadataItem) &&
    !getIsMetadataItemCustom(objectMetadataItem);
  const showObjectColorInIconPicker =
    !isStandardObject &&
    (!isDefined(objectMetadataItem) ||
      getIsMetadataItemCustom(objectMetadataItem));
  watch('description');
  watch('icon');
  const objectIconColor = watch('color');
  const resolvedIconColor = getObjectColorWithFallback({
    nameSingular: objectMetadataItem?.nameSingular ?? watch('nameSingular'),
    isSystem: objectMetadataItem?.isSystem ?? false,
    color: objectIconColor,
  });

  const fillLabelPlural = (labelSingular: string | undefined) => {
    if (!isDefined(labelSingular)) {
      return;
    }

    const labelPluralFromSingularLabel = plural(labelSingular);
    setValue('labelPlural', labelPluralFromSingularLabel, {
      shouldDirty: true,
      shouldValidate: true,
    });
    if (isLabelSyncedWithName) {
      fillObjectNamesFromLabels({
        labelSingular,
        labelPlural: labelPluralFromSingularLabel,
      });
    }
  };

  const hasApiSettings =
    isDefined(conflictingObjectMetadataItem) || !isDefined(objectMetadataItem);

  const descriptionTextAreaId = `${objectMetadataItem?.id}-description`;
  const labelSingularTextInputId = `${objectMetadataItem?.id}-label-singular`;
  const labelPluralTextInputId = `${objectMetadataItem?.id}-label-plural`;

  return (
    <>
      <StyledInputsContainer>
        <StyledInputContainer>
          <StyledLabel>
            {t(SETTINGS_OBJECT_FORM_DEFINITION.icon.label)}
          </StyledLabel>
          <Controller
            name="icon"
            control={control}
            defaultValue={objectMetadataItem?.icon ?? 'IconListNumbers'}
            render={({ field: { onChange, value } }) => (
              <IconPicker
                selectedIconKey={value}
                iconColor={resolvedIconColor}
                disabled={disableEdition}
                dropdownId={
                  isDefined(objectMetadataItem)
                    ? `settings-object-about-icon-${objectMetadataItem.id}`
                    : 'settings-new-object-about-icon'
                }
                iconColorPicker={
                  showObjectColorInIconPicker
                    ? {
                        selectedColor: resolvedIconColor,
                        onColorChange: (nextColor) => {
                          setValue('color', nextColor, {
                            shouldDirty: true,
                            shouldValidate: true,
                          });
                          onNewDirtyField?.();
                        },
                      }
                    : undefined
                }
                onChange={({ iconKey }) => {
                  if (disableEdition) {
                    return;
                  }
                  onChange(iconKey);
                  onNewDirtyField?.();
                }}
              />
            )}
          />
        </StyledInputContainer>
        <Controller
          key={`object-labelSingular-text-input`}
          name="labelSingular"
          control={control}
          defaultValue={objectMetadataItem?.labelSingular ?? ''}
          render={({ field: { onChange, value }, formState: { errors } }) => (
            <SettingsTextInput
              instanceId={labelSingularTextInputId}
              // TODO we should discuss on how to notify user about form validation schema issue, from now just displaying red borders
              noErrorHelper={true}
              error={errors.labelSingular?.message}
              label={t(SETTINGS_OBJECT_FORM_DEFINITION.labelSingular.label)}
              placeholder={t`Listing`}
              value={value}
              onChange={(value) => {
                onChange(capitalize(value));
                fillLabelPlural(capitalize(value));
              }}
              onBlur={() => onNewDirtyField?.()}
              disabled={disableEdition}
              fullWidth
              maxLength={OBJECT_NAME_MAXIMUM_LENGTH}
            />
          )}
        />
        <Controller
          key={`object-labelPlural-text-input`}
          name="labelPlural"
          control={control}
          defaultValue={objectMetadataItem?.labelPlural ?? ''}
          render={({ field: { onChange, value }, formState: { errors } }) => (
            <SettingsTextInput
              instanceId={labelPluralTextInputId}
              // TODO we should discuss on how to notify user about form validation schema issue, from now just displaying red borders
              noErrorHelper={true}
              error={errors.labelPlural?.message}
              label={t(SETTINGS_OBJECT_FORM_DEFINITION.labelPlural.label)}
              placeholder={t`Listings`}
              value={value}
              onChange={(value) => {
                onChange(capitalize(value));
                if (isLabelSyncedWithName) {
                  fillObjectNamesFromLabels({
                    labelSingular,
                    labelPlural: capitalize(value),
                  });
                }
              }}
              onBlur={() => onNewDirtyField?.()}
              disabled={disableEdition}
              fullWidth
              maxLength={OBJECT_NAME_MAXIMUM_LENGTH}
            />
          )}
        />
      </StyledInputsContainer>
      <Controller
        name="description"
        control={control}
        render={({ field: { onChange, value } }) => (
          <TextArea
            textAreaId={descriptionTextAreaId}
            placeholder={t`Write a description`}
            minRows={4}
            maxRows={5}
            value={value ?? undefined}
            onChange={(nextValue) => onChange(nextValue ?? null)}
            onBlur={() => onNewDirtyField?.()}
            disabled={disableEdition}
          />
        )}
      />
      {hasApiSettings && (
        <StyledApiSettingsContainer>
          {isDefined(conflictingObjectMetadataItem) && (
            <InlineBanner
              status="info"
              action={
                <InlineBanner.Action
                  onClick={() =>
                    navigateSettings(SettingsPath.ObjectDetail, {
                      objectNamePlural:
                        conflictingObjectMetadataItem.namePlural,
                    })
                  }
                >{t`Open`}</InlineBanner.Action>
              }
            >{t`An object with this name already exists`}</InlineBanner>
          )}
          {!isDefined(objectMetadataItem) && (
            <Controller
              name="skipNameField"
              control={control}
              defaultValue={false}
              render={({ field: { onChange, value } }) => (
                <Card.Root>
                  <SettingsOptionCardContentSwitch
                    Icon={IconLink}
                    title={t(
                      SETTINGS_OBJECT_FORM_DEFINITION.skipNameField.label,
                    )}
                    description={t`Useful for pivot/junction tables`}
                    checked={value ?? false}
                    disabled={disableEdition}
                    onChange={(value) => {
                      onChange(value);
                      onNewDirtyField?.();
                    }}
                  />
                </Card.Root>
              )}
            />
          )}
        </StyledApiSettingsContainer>
      )}
    </>
  );
};
