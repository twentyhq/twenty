import { type RoleManifest } from 'twenty-shared/application';
import { styled } from '@linaria/react';
import { Section } from 'twenty-ui/components/layout';
import { Checkbox } from 'twenty-ui/primitives/input';
import { useTheme, themeCssVariables } from 'twenty-ui/theme';
import { useLingui } from '@lingui/react/macro';

import { SETTINGS_ROLE_APPLICABILITY_OPTIONS } from '@/settings/roles/role-settings/constants/SettingsRoleApplicabilityOptions';
import { SETTINGS_ROLE_FORM_DEFINITION } from '@/settings/roles/role/constants/SettingsRoleFormDefinition';

const StyledCheckboxContainer = styled.div<{ disabled: boolean }>`
  align-items: center;
  border-radius: ${themeCssVariables.border.radius.sm};
  cursor: ${({ disabled }) => (disabled ? 'not-allowed' : 'pointer')};
  display: flex;
  justify-content: space-between;
  padding: ${themeCssVariables.spacing[1]};
  transition: background-color
    calc(${themeCssVariables.animation.duration.normal} * 1s) ease;

  &:hover {
    background-color: ${themeCssVariables.background.transparent.light};
  }
`;

const StyledCheckboxLabel = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[1]};
`;

type SettingsRoleApplicabilityValues = Pick<
  RoleManifest,
  'canBeAssignedToUsers' | 'canBeAssignedToAgents' | 'canBeAssignedToApiKeys'
>;

type SettingsRoleApplicabilityProps = {
  values: SettingsRoleApplicabilityValues;
  onApplicabilityChange: (
    key: keyof SettingsRoleApplicabilityValues,
    value: boolean,
  ) => void;
  isEditable: boolean;
};

export const SettingsRoleApplicability = ({
  values,
  onApplicabilityChange,
  isEditable,
}: SettingsRoleApplicabilityProps) => {
  const { t } = useLingui();
  const theme = useTheme();

  return (
    <Section.Root>
      <Section.Header
        title={t(SETTINGS_ROLE_FORM_DEFINITION.assignableTo.label)}
        description={t`Control which types of entities this role can be assigned to`}
      />
      <div>
        {SETTINGS_ROLE_APPLICABILITY_OPTIONS.map((option) => (
          <StyledCheckboxContainer
            disabled={!isEditable}
            key={option.key}
            onClick={() =>
              isEditable &&
              onApplicabilityChange(option.key, !values[option.key])
            }
          >
            <StyledCheckboxLabel>
              <option.Icon size={theme.icon.size.sm} />
              <span>{t(option.label)}</span>
            </StyledCheckboxLabel>
            <Checkbox
              aria-label={t(option.label)}
              checked={values[option.key] ?? false}
              onCheckedChange={(isChecked) => {
                onApplicabilityChange(option.key, isChecked);
              }}
              disabled={!isEditable}
              onClick={(event) => event.stopPropagation()}
            />
          </StyledCheckboxContainer>
        ))}
      </div>
    </Section.Root>
  );
};
