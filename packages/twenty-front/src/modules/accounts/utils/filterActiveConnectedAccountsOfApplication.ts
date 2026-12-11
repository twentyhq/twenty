import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { isDefined } from 'twenty-shared/utils';

export const filterActiveConnectedAccountsOfApplication = <
  TConnectedAccount extends Pick<
    ConnectedAccount,
    'applicationId' | 'archivedAt'
  >,
>({
  connectedAccounts,
  applicationId,
}: {
  connectedAccounts: TConnectedAccount[] | null;
  applicationId: string | undefined;
}): TConnectedAccount[] =>
  (connectedAccounts ?? []).filter(
    (connectedAccount) =>
      isDefined(applicationId) &&
      connectedAccount.applicationId === applicationId &&
      !isDefined(connectedAccount.archivedAt),
  );
