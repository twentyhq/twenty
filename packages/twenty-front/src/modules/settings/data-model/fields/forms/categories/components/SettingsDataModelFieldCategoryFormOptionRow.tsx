import { computeOptionValueFromLabel } from '@/object-metadata/utils/computeOptionValueFromLabel';
import { OPTION_VALUE_MAXIMUM_LENGTH } from '@/settings/data-model/constants/OptionValueMaximumLength';
import { IconPicker } from '@/ui/input/components/IconPicker';
import { SettingsTextInput } from '@/ui/input/components/SettingsTextInput';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';
import { useLingui } from '@lingui/react/macro';
import { styled } from '@linaria/react';
import { type FieldMetadataCategoryOption } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import { IconDotsVertical, IconGripVertical, IconTrash } from 'twenty-ui/icon';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

type SettingsDataModelFieldCategoryFormOptionRowProps = {
  category: FieldMetadataCategoryOption;
  // A saved category's value is stored on records, so renaming it must keep it
  isValueLocked: boolean;
  isNewRow?: boolean;
  disabled?: boolean;
  onChange: (category: FieldMetadataCategoryOption) => void;
  onRemove?: () => void;
  onInputEnter?: () => void;
};

const StyledRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[6]};
  padding: ${themeCssVariables.spacing['1.5']} 0;
`;

const StyledIconGripVerticalContainer = styled.span`
  align-items: center;
  display: flex;
`;

const StyledLabelInputContainer = styled.div`
  flex-grow: 1;

  & input {
    height: ${themeCssVariables.spacing[6]};
  }
`;

export const SettingsDataModelFieldCategoryFormOptionRow = ({
  category,
  isValueLocked,
  isNewRow,
  disabled,
  onChange,
  onRemove,
  onInputEnter,
}: SettingsDataModelFieldCategoryFormOptionRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const actionsDropdownId = `category-actions-dropdown-${category.id}`;

  return (
    <StyledRow>
      <StyledIconGripVerticalContainer>
        <IconGripVertical
          size={theme.icon.size.md}
          stroke={theme.icon.stroke.sm}
          color={theme.font.color.extraLight}
        />
      </StyledIconGripVerticalContainer>
      <IconPicker
        dropdownId={`category-icon-picker-${category.id}`}
        selectedIconKey={category.icon}
        onChange={({ iconKey }) => onChange({ ...category, icon: iconKey })}
        variant="ghost"
        size="sm"
        disabled={disabled}
      />
      <StyledLabelInputContainer>
        <SettingsTextInput
          instanceId={`category-option-label-${category.id}`}
          value={category.label}
          onChange={(label) =>
            onChange({
              ...category,
              label,
              value: isValueLocked
                ? category.value
                : computeOptionValueFromLabel(label),
            })
          }
          maxLength={OPTION_VALUE_MAXIMUM_LENGTH}
          disabled={disabled}
          onInputEnter={onInputEnter}
          autoFocusOnMount={isNewRow}
          autoSelectOnMount={isNewRow}
        />
      </StyledLabelInputContainer>
      {isDefined(onRemove) && (
        <DropdownRoot dropdownId={actionsDropdownId} type="menu">
          <Dropdown.Trigger
            render={
              <LightIconButton emphasis="subtle" aria-label={t`More options`}>
                <IconDotsVertical />
              </LightIconButton>
            }
          />
          <DropdownContent side="right" align="start">
            <Dropdown.Section>
              <Dropdown.ActionItem
                color="danger"
                startIcon={<IconTrash />}
                onClick={onRemove}
              >{t`Remove option`}</Dropdown.ActionItem>
            </Dropdown.Section>
          </DropdownContent>
        </DropdownRoot>
      )}
    </StyledRow>
  );
};
