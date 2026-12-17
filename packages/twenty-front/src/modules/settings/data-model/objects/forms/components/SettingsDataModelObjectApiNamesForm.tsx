import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { SETTINGS_OBJECT_FORM_DEFINITION } from '@/settings/data-model/objects/forms/constants/SettingsObjectFormDefinition';
import { useFillObjectNamesFromLabels } from '@/settings/data-model/objects/forms/hooks/useFillObjectNamesFromLabels';
import { OBJECT_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/ObjectNameMaximumLength';
import { type SettingsDataModelObjectAboutFormValues } from '@/settings/data-model/validation-schemas/settingsDataModelObjectAboutFormSchema';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Controller, useFormContext } from 'react-hook-form';
import { IconInfoCircle, IconRefresh } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card, Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';
import { type StringKeyOf } from 'type-fest';

type SettingsDataModelObjectApiNamesFormProps = {
  disableEdition?: boolean;
  objectMetadataItem?: EnrichedObjectMetadataItem;
  onNewDirtyField?: () => void;
  isSyncSwitchShown?: boolean;
};

const StyledApiNameInputsContainer = styled.div<{ hasSyncSwitch: boolean }>`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
  padding-top: ${({ hasSyncSwitch }) =>
    hasSyncSwitch ? themeCssVariables.spacing[4] : '0'};
`;

export const SettingsDataModelObjectApiNamesForm = ({
  disableEdition = false,
  objectMetadataItem,
  onNewDirtyField,
  isSyncSwitchShown = true,
}: SettingsDataModelObjectApiNamesFormProps) => {
  const theme = useTheme();
  const { t } = useLingui();
  const { fillObjectNamesFromLabels } = useFillObjectNamesFromLabels();
  const { control, watch } =
    useFormContext<SettingsDataModelObjectAboutFormValues>();

  const isLabelSyncedWithName = watch('isLabelSyncedWithName') ?? true;

  return (
    <>
      {isSyncSwitchShown && (
        <Controller
          name="isLabelSyncedWithName"
          control={control}
          defaultValue={objectMetadataItem?.isLabelSyncedWithName}
          render={({ field: { onChange, value } }) => (
            <Card.Root>
              <SettingsOptionCardContentSwitch
                Icon={IconRefresh}
                title={t(
                  SETTINGS_OBJECT_FORM_DEFINITION.isLabelSyncedWithName.label,
                )}
                description={t`Should changing an object's label also change the API?`}
                checked={value ?? true}
                disabled={disableEdition}
                onChange={(value) => {
                  onChange(value);
                  if (value) {
                    fillObjectNamesFromLabels({
                      labelSingular: watch('labelSingular'),
                      labelPlural: watch('labelPlural'),
                    });
                  }
                  onNewDirtyField?.();
                }}
              />
            </Card.Root>
          )}
        />
      )}
      <Collapsible.Root open={!isSyncSwitchShown || !isLabelSyncedWithName}>
        <Collapsible.Panel dimension="height" containAnimation={false}>
          <StyledApiNameInputsContainer hasSyncSwitch={isSyncSwitchShown}>
            {[
              {
                label: t(SETTINGS_OBJECT_FORM_DEFINITION.nameSingular.label),
                fieldName:
                  'nameSingular' as const satisfies StringKeyOf<EnrichedObjectMetadataItem>,
                placeholder: `listing`,
                defaultValue: objectMetadataItem?.nameSingular ?? '',
              },
              {
                label: t(SETTINGS_OBJECT_FORM_DEFINITION.namePlural.label),
                fieldName:
                  'namePlural' as const satisfies StringKeyOf<EnrichedObjectMetadataItem>,
                placeholder: `listings`,
                defaultValue: objectMetadataItem?.namePlural ?? '',
              },
            ].map(({ fieldName, label, placeholder, defaultValue }) => (
              <Controller
                key={`object-${fieldName}-text-input`}
                name={fieldName}
                control={control}
                defaultValue={defaultValue}
                render={({
                  field: { onChange, value },
                  formState: { errors },
                }) => (
                  <SettingsTextInput
                    instanceId={`${objectMetadataItem?.id}-${fieldName}`}
                    label={label}
                    placeholder={placeholder}
                    value={value}
                    onChange={onChange}
                    disabled={disableEdition}
                    fullWidth
                    maxLength={OBJECT_NAME_MAXIMUM_LENGTH}
                    onBlur={() => onNewDirtyField?.()}
                    error={errors[fieldName]?.message}
                    noErrorHelper={true}
                    RightIcon={() => (
                      <Tooltip
                        content={t`Input must be in camel case and cannot start with a number`}
                        sideOffset={5}
                        side="bottom"
                        positionMethod="fixed"
                        delay={TooltipDelay.shortDelay}
                      >
                        <IconInfoCircle
                          size={theme.icon.size.md}
                          color={theme.font.color.tertiary}
                        />
                      </Tooltip>
                    )}
                  />
                )}
              />
            ))}
          </StyledApiNameInputsContainer>
        </Collapsible.Panel>
      </Collapsible.Root>
    </>
  );
};
