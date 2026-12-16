import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { themeCssVariables } from 'twenty-ui/theme';

type SettingsDataModelFieldSelectFormOptionColumnsProps = {
  className?: string;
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
`;

const StyledLeadingColumn = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  justify-content: space-between;
  padding-right: ${themeCssVariables.spacing[2]};
  width: ${themeCssVariables.spacing[15]};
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

const StyledTrailingColumn = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  margin-left: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[6]};
  min-width: ${themeCssVariables.spacing[6]};
`;

export const SettingsDataModelFieldSelectFormOptionColumns = ({
  className,
  isApiValueVisible,
  leading,
  apiValue,
  label,
  description,
  trailing,
}: SettingsDataModelFieldSelectFormOptionColumnsProps) => (
  <StyledColumns className={className}>
    <StyledLeadingColumn>{leading}</StyledLeadingColumn>
    <Collapsible.Root open={isApiValueVisible}>
      <Collapsible.Panel dimension="width" containAnimation={false}>
        <StyledApiValueColumn>{apiValue}</StyledApiValueColumn>
      </Collapsible.Panel>
    </Collapsible.Root>
    <StyledLabelColumn>{label}</StyledLabelColumn>
    <StyledDescriptionColumn>{description}</StyledDescriptionColumn>
    <StyledTrailingColumn>{trailing}</StyledTrailingColumn>
  </StyledColumns>
);
