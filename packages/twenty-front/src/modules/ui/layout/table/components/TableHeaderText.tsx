import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledTableHeaderText = styled.div`
  min-width: 0;
  padding-bottom: ${themeCssVariables.spacing['0.5']};
`;

export { StyledTableHeaderText as TableHeaderText };
