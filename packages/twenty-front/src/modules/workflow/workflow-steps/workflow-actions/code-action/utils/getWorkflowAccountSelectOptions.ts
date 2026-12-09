import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { isNonEmptyString } from '@sniptt/guards';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const getWorkflowAccountSelectOptions = ({
  accounts,
  applicationId,
  connectionProviderName,
  connectionProviders,
}: {
  accounts: Pick<
    ConnectedAccount,
    | 'id'
    | 'applicationId'
    | 'connectionProviderId'
    | 'name'
    | 'handle'
    | 'archivedAt'
  >[];
  applicationId: string | undefined;
  connectionProviderName: string | undefined;
  connectionProviders: { id: string; name: string }[];
}): SelectOption[] => {
  if (
    !isNonEmptyString(applicationId) ||
    !isNonEmptyString(connectionProviderName)
  ) {
    return [];
  }

  const connectionProviderId = connectionProviders.find(
    (provider) => provider.name === connectionProviderName,
  )?.id;

  if (!isNonEmptyString(connectionProviderId)) {
    return [];
  }

  return accounts
    .filter(
      (account) =>
        account.applicationId === applicationId &&
        account.connectionProviderId === connectionProviderId &&
        account.archivedAt === null,
    )
    .map((account) => ({
      value: account.id,
      label: isNonEmptyString(account.name) ? account.name : account.handle,
    }));
};
