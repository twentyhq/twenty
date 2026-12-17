import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Controller, useFormContext } from 'react-hook-form';
import { IDENTIFIER_MAX_CHAR_LENGTH } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { computeMetadataNameFromLabel } from '@/object-metadata/utils/computeMetadataNameFromLabel';
import { SettingsOptionCardContentSwitch } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSwitch';
import { type SettingsDataModelFieldIconLabelFormValues } from '@/settings/data-model/types/SettingsDataModelFieldIconLabelFormValues';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { SETTINGS_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/constants/SettingsFieldFormDefinition';
import { IconInfoCircle, IconRefresh } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card, Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledApiNameInputContainer = styled.div`
  padding-top: ${themeCssVariables.spacing[4]};
`;

type SettingsDataModelFieldApiNameFormProps = {
  fieldMetadataItem: FieldMetadataItem;
  readonly?: boolean;
};

export const SettingsDataModelFieldApiNameForm = ({
  fieldMetadataItem,
  readonly = false,
}: SettingsDataModelFieldApiNameFormProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { control, setValue, watch } =
    useFormContext<SettingsDataModelFieldIconLabelFormValues>();

  const isLabelSyncedWithName = watch('isLabelSyncedWithName');

  return (
    <>
      <Controller
        name="isLabelSyncedWithName"
        control={control}
        defaultValue={fieldMetadataItem.isLabelSyncedWithName ?? true}
        render={({ field: { onChange, value } }) => (
          <Card.Root>
            <SettingsOptionCardContentSwitch
              Icon={IconRefresh}
              title={t(
                SETTINGS_FIELD_FORM_DEFINITION.isLabelSyncedWithName.label,
              )}
              description={t`Should changing a field's label also change the API name?`}
              checked={value ?? true}
              disabled={readonly}
              onChange={(value) => {
                onChange(value);
                const label = watch('label');
                if (value && isDefined(label)) {
                  setValue('name', computeMetadataNameFromLabel(label), {
                    shouldDirty: true,
                    shouldValidate: true,
                  });
                }
              }}
            />
          </Card.Root>
        )}
      />
      <Collapsible.Root open={!isLabelSyncedWithName}>
        <Collapsible.Panel dimension="height" containAnimation={false}>
          <StyledApiNameInputContainer>
            <Controller
              name="name"
              control={control}
              defaultValue={fieldMetadataItem.name}
              render={({
                field: { onBlur, onChange, value },
                fieldState: { error },
              }) => (
                <SettingsTextInput
                  instanceId={`${fieldMetadataItem.id}-name`}
                  label={t(SETTINGS_FIELD_FORM_DEFINITION.name.label)}
                  placeholder={t`employees`}
                  value={value}
                  onChange={onChange}
                  onBlur={onBlur}
                  error={error?.message}
                  readOnly={readonly}
                  fullWidth
                  maxLength={IDENTIFIER_MAX_CHAR_LENGTH}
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
          </StyledApiNameInputContainer>
        </Collapsible.Panel>
      </Collapsible.Root>
    </>
  );
};
