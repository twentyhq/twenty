import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { SettingsAccountsConnectedAccountsRowRightContainer } from '@/settings/accounts/components/SettingsAccountsConnectedAccountsRowRightContainer';
import { SettingsConnectedAccountName } from '@/settings/accounts/components/SettingsConnectedAccountName';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { themeCssVariables } from 'twenty-ui/theme';

const StyledTableRowContainer = styled.div`
  > * {
    &:hover {
      background-color: ${themeCssVariables.background.transparent.light};
      cursor: pointer;
    }
  }
`;

type SettingsConnectedAccountsTableRowProps = {
  account: ConnectedAccount;
  action?: ReactNode;
};

export const SettingsConnectedAccountsTableRow = ({
  account,
  action,
}: SettingsConnectedAccountsTableRowProps) => {
  const row = (
    <TableRow key={account.id} gridTemplateColumns="minmax(0, 1fr) auto">
      <TableCell
        color={themeCssVariables.font.color.primary}
        minWidth="0"
        overflow="hidden"
      >
        <SettingsConnectedAccountName connectedAccount={account} />
      </TableCell>
      <TableCell align="right">
        <SettingsAccountsConnectedAccountsRowRightContainer
          account={account}
          action={action}
        />
      </TableCell>
    </TableRow>
  );

  return isDefined(action) ? (
    row
  ) : (
    <StyledTableRowContainer>{row}</StyledTableRowContainer>
  );
};
