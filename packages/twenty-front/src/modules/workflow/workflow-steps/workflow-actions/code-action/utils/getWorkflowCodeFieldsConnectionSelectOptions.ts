import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const getWorkflowCodeFieldsConnectionSelectOptions = ({
  accounts,
  applicationId,
  connectionProviderName,
  connectionProviders,
  selectedConnectionId,
  otherMemberConnectionLabel,
}: {
  accounts: Pick<
    ConnectedAccount,
    'id' | 'applicationId' | 'connectionProviderId' | 'name' | 'handle'
  >[];
  applicationId: string;
  connectionProviderName: string | undefined;
  connectionProviders: { id: string; name: string }[];
  selectedConnectionId: string | undefined;
  otherMemberConnectionLabel: string;
}): SelectOption[] => {
  const isRestrictedToProvider = isNonEmptyString(connectionProviderName);
  // A named provider that can't be resolved must match no account, not every one
  const connectionProviderId = connectionProviders.find(
    (connectionProvider) => connectionProvider.name === connectionProviderName,
  )?.id;

  const options = accounts
    .filter(
      (account) =>
        account.applicationId === applicationId &&
        (!isRestrictedToProvider ||
          (isDefined(connectionProviderId) &&
            account.connectionProviderId === connectionProviderId)),
    )
    .map((account) => ({
      value: account.id,
      label: isNonEmptyString(account.name) ? account.name : account.handle,
    }));

  // A step saved by another member keeps their connection, which this member cannot list
  if (
    isNonEmptyString(selectedConnectionId) &&
    !options.some((option) => option.value === selectedConnectionId)
  ) {
    return [
      { value: selectedConnectionId, label: otherMemberConnectionLabel },
      ...options,
    ];
  }

  return options;
};
