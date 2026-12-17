import { type FieldMetadataType } from '~/generated-metadata/graphql';
import { StyledSettingsDataModelFieldFormColumn } from '@/settings/data-model/fields/forms/components/StyledSettingsDataModelFieldFormColumn';
import { StyledSettingsDataModelFieldFormColumns } from '@/settings/data-model/fields/forms/components/StyledSettingsDataModelFieldFormColumns';
import { StyledSettingsDataModelFieldFormLabel } from '@/settings/data-model/fields/forms/components/StyledSettingsDataModelFieldFormLabel';
import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { SettingsDataModelFieldIconLabelForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIconLabelForm';
import { SettingsDataModelFieldTypeSelect } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldTypeSelect';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { SETTINGS_FIELD_FORM_DEFINITION } from '@/settings/data-model/fields/forms/constants/SettingsFieldFormDefinition';
import { useLingui } from '@lingui/react/macro';
import { useIsMobile } from 'twenty-ui/utilities';

type SettingsDataModelNewFieldNameAndTypeFormProps = {
  fieldType: FieldMetadataType;
  onFieldTypeChange: (fieldType: SettingsFieldType) => void;
};

export const SettingsDataModelNewFieldNameAndTypeForm = ({
  fieldType,
  onFieldTypeChange,
}: SettingsDataModelNewFieldNameAndTypeFormProps) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();

  return (
    <StyledSettingsDataModelFieldFormColumns isMobile={isMobile}>
      <StyledSettingsDataModelFieldFormColumn>
        <StyledSettingsDataModelFieldFormLabel>
          {t(SETTINGS_FIELD_FORM_DEFINITION.label.label)}
        </StyledSettingsDataModelFieldFormLabel>
        <SettingsDataModelFieldIconLabelForm
          maxLength={FIELD_NAME_MAXIMUM_LENGTH}
          isCreationMode={true}
        />
      </StyledSettingsDataModelFieldFormColumn>
      <StyledSettingsDataModelFieldFormColumn>
        <SettingsDataModelFieldTypeSelect
          value={fieldType}
          onChange={onFieldTypeChange}
        />
      </StyledSettingsDataModelFieldFormColumn>
    </StyledSettingsDataModelFieldFormColumns>
  );
};
