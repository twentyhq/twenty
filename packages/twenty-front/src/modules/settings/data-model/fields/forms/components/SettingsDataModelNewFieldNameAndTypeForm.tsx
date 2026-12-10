import { FIELD_NAME_MAXIMUM_LENGTH } from '@/settings/data-model/constants/FieldNameMaximumLength';
import { SettingsDataModelFieldIconLabelForm } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldIconLabelForm';
import { SettingsDataModelFieldTypeSelect } from '@/settings/data-model/fields/forms/components/SettingsDataModelFieldTypeSelect';
import { type SettingsFieldType } from '@/settings/data-model/types/SettingsFieldType';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { themeCssVariables } from 'twenty-ui/theme';
import { useIsMobile } from 'twenty-ui/utilities';

const StyledColumns = styled.div<{ isMobile: boolean }>`
  display: grid;
  gap: ${themeCssVariables.spacing[4]};
  grid-template-columns: ${({ isMobile }) => (isMobile ? '1fr' : '1fr 1fr')};
`;

const StyledColumn = styled.div`
  min-width: 0;
`;

const StyledLabel = styled.span`
  color: ${themeCssVariables.font.color.light};
  display: block;
  font-size: ${themeCssVariables.font.size.xs};
  font-weight: ${themeCssVariables.font.weight.semiBold};
  margin-bottom: ${themeCssVariables.spacing[1]};
`;

type SettingsDataModelNewFieldNameAndTypeFormProps = {
  fieldType: SettingsFieldType;
  onFieldTypeChange: (fieldType: SettingsFieldType) => void;
};

export const SettingsDataModelNewFieldNameAndTypeForm = ({
  fieldType,
  onFieldTypeChange,
}: SettingsDataModelNewFieldNameAndTypeFormProps) => {
  const { t } = useLingui();
  const isMobile = useIsMobile();

  return (
    <StyledColumns isMobile={isMobile}>
      <StyledColumn>
        <StyledLabel>{t`Name`}</StyledLabel>
        <SettingsDataModelFieldIconLabelForm
          maxLength={FIELD_NAME_MAXIMUM_LENGTH}
          isCreationMode={true}
        />
      </StyledColumn>
      <StyledColumn>
        <SettingsDataModelFieldTypeSelect
          value={fieldType}
          onChange={onFieldTypeChange}
        />
      </StyledColumn>
    </StyledColumns>
  );
};
