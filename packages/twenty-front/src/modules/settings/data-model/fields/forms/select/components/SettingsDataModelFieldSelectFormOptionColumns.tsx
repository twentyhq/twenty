import { SettingsDataModelFieldSelectFormOptionTrailingColumn } from '@/settings/data-model/fields/forms/select/components/SettingsDataModelFieldSelectFormOptionTrailingColumn';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

type SettingsDataModelFieldSelectFormOptionColumnsProps = {
  isApiValueVisible: boolean;
  leading?: ReactNode;
  apiValue: ReactNode;
  label: ReactNode;
  description: ReactNode;
  trailing?: ReactNode;
};

const StyledColumns = styled.div`
  align-items: center;
  display: flex;
  width: 100%;
`;

const StyledLeadingColumn = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  padding-right: ${themeCssVariables.spacing[2]};
  width: ${themeCssVariables.spacing[16]};
`;

const StyledApiValueColumn = styled.div`
  padding-right: ${themeCssVariables.spacing[2]};
  white-space: nowrap;
  width: calc(
    ${themeCssVariables.spacing[32]} + ${themeCssVariables.spacing[2]}
  );
`;

const StyledLabelColumn = styled.div`
  flex: 2 1 0;
  min-width: 0;
`;

const StyledDescriptionColumn = styled.div`
  flex: 3 1 0;
  margin-left: ${themeCssVariables.spacing[2]};
  min-width: 0;
`;

export const SettingsDataModelFieldSelectFormOptionColumns = ({
  isApiValueVisible,
  leading,
  apiValue,
  label,
  description,
  trailing,
}: SettingsDataModelFieldSelectFormOptionColumnsProps) => (
  <StyledColumns>
    <StyledLeadingColumn>{leading}</StyledLeadingColumn>
    <Collapsible.Root open={isApiValueVisible}>
      <Collapsible.Panel dimension="width" containAnimation={false}>
        <StyledApiValueColumn>{apiValue}</StyledApiValueColumn>
      </Collapsible.Panel>
    </Collapsible.Root>
    <StyledLabelColumn>{label}</StyledLabelColumn>
    <StyledDescriptionColumn>{description}</StyledDescriptionColumn>
    {isDefined(trailing) && (
      <SettingsDataModelFieldSelectFormOptionTrailingColumn>
        {trailing}
      </SettingsDataModelFieldSelectFormOptionTrailingColumn>
    )}
  </StyledColumns>
);
