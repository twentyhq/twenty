import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const getWorkflowCodeFieldsConnectionSelectOptions = ({
  accounts,
  applicationId,
  connectionProviderUniversalIdentifier,
  connectionProviders,
  selectedConnectionId,
  otherMemberConnectionLabel,
}: {
  accounts: Pick<
    ConnectedAccount,
    'id' | 'applicationId' | 'connectionProviderId' | 'name' | 'handle'
  >[];
  applicationId: string;
  connectionProviderUniversalIdentifier: string | undefined;
  connectionProviders: { id: string; universalIdentifier: string }[];
  selectedConnectionId: string | undefined;
  otherMemberConnectionLabel: string;
}): SelectOption[] => {
  const connectionProviderId = isNonEmptyString(
    connectionProviderUniversalIdentifier,
  )
    ? connectionProviders.find(
        (connectionProvider) =>
          connectionProvider.universalIdentifier ===
          connectionProviderUniversalIdentifier,
      )?.id
    : undefined;

  const options = accounts
    .filter(
      (account) =>
        isDefined(connectionProviderId) &&
        account.applicationId === applicationId &&
        account.connectionProviderId === connectionProviderId,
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
