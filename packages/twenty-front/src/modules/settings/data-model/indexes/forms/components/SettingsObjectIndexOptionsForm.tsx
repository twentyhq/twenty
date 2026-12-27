import { Select } from '@/ui/input/components/Select';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { Controller, useFormContext } from 'react-hook-form';
import { themeCssVariables } from 'twenty-ui/theme';
import { IndexType } from '~/generated-metadata/graphql';
import { SETTINGS_OBJECT_INDEX_FORM_DEFINITION } from '@/settings/data-model/indexes/forms/constants/SettingsObjectIndexFormDefinition';
import { SETTINGS_OBJECT_INDEX_TYPE_LABELS } from '@/settings/data-model/indexes/forms/constants/SettingsObjectIndexTypeLabels';
import { type SettingsObjectNewIndexFormValues } from '@/settings/data-model/indexes/forms/validation-schemas/settingsObjectNewIndexFormSchema';

const StyledContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const StyledFieldLabel = styled.div`
  color: ${themeCssVariables.font.color.light};
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

export const SettingsObjectIndexOptionsForm = () => {
  const { t } = useLingui();
  const { control } = useFormContext<SettingsObjectNewIndexFormValues>();

  return (
    <StyledContent>
      <div>
        <StyledFieldLabel>
          {t(SETTINGS_OBJECT_INDEX_FORM_DEFINITION.indexType.label)}
        </StyledFieldLabel>
        <Controller
          name="indexType"
          control={control}
          render={({ field: { value, onChange } }) => (
            <Select
              dropdownId="settings-object-new-index-type"
              value={value}
              options={Object.values(IndexType).map((indexType) => ({
                value: indexType,
                label: t(SETTINGS_OBJECT_INDEX_TYPE_LABELS[indexType]),
              }))}
              onChange={onChange}
              fullWidth
            />
          )}
        />
      </div>
    </StyledContent>
  );
};
