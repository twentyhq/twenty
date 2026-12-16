import { styled } from '@linaria/react';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledTableFooter = styled.div`
  border-top: 1px solid ${themeCssVariables.border.color.light};
  display: flex;
  justify-content: flex-end;
  padding-top: ${themeCssVariables.spacing[2]};

  *:has(> [data-table-row]:last-child > [data-table-header]) + & {
    border-top: none;
  }
`;

export { StyledTableFooter as TableFooter };
