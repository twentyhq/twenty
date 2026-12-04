import { type ConnectedAccount } from '@/accounts/types/ConnectedAccount';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';

export const getWorkflowCodeFieldsConnectionSelectOptions = ({
  accounts,
  applicationId,
  connectionProviderId,
  selectedConnectionId,
  otherMemberConnectionLabel,
}: {
  accounts: Pick<
    ConnectedAccount,
    'id' | 'applicationId' | 'connectionProviderId' | 'name' | 'handle'
  >[];
  applicationId: string;
  connectionProviderId: string | undefined;
  selectedConnectionId: string | undefined;
  otherMemberConnectionLabel: string;
}): SelectOption[] => {
  const options = accounts
    .filter(
      (account) =>
        account.applicationId === applicationId &&
        (!isDefined(connectionProviderId) ||
          account.connectionProviderId === connectionProviderId),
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
