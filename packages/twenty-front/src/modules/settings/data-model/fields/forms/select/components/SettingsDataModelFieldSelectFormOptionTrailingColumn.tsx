import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { themeCssVariables } from 'twenty-ui/theme';

type SettingsDataModelFieldSelectFormOptionTrailingColumnProps = {
  children: ReactNode;
};

const StyledTrailingColumn = styled.div`
  align-items: center;
  display: flex;
  flex-shrink: 0;
  margin-left: ${themeCssVariables.spacing[2]};
  min-height: ${themeCssVariables.spacing[6]};
  min-width: ${themeCssVariables.spacing[6]};
`;

export const SettingsDataModelFieldSelectFormOptionTrailingColumn = ({
  children,
}: SettingsDataModelFieldSelectFormOptionTrailingColumnProps) => (
  <StyledTrailingColumn>{children}</StyledTrailingColumn>
);
