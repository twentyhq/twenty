import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useMyConnectedAccounts } from '@/settings/accounts/hooks/useMyConnectedAccounts';
import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { WORKFLOW_STEP_CONNECTED_ACCOUNT_HANDLE } from '@/workflow/graphql/queries/workflowStepConnectedAccountHandle';
import { getWorkflowCodeFieldsConnectionSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsConnectionSelectOptions';
import { useLingui } from '@lingui/react/macro';
import { useQuery } from '@apollo/client/react';
import { isNonEmptyString } from '@sniptt/guards';
import { ConnectedAccountProvider } from 'twenty-shared/types';
import { isValidUuid } from 'twenty-shared/utils';
import { useFindApplicationConnectionProviders } from '~/pages/settings/applications/hooks/useFindApplicationConnectionProviders';

const APP_PROVIDERS: ReadonlySet<ConnectedAccountProvider> = new Set([
  ConnectedAccountProvider.APP,
]);

type WorkflowEditActionConnectionFieldInputProps = {
  label: string;
  connectionId: string | undefined;
  applicationId: string;
  connectionProviderUniversalIdentifier: string | undefined;
  readonly?: boolean;
  onChange: (value: string | null) => void;
};

export const WorkflowEditActionConnectionFieldInput = ({
  label,
  connectionId,
  applicationId,
  connectionProviderUniversalIdentifier,
  readonly,
  onChange,
}: WorkflowEditActionConnectionFieldInputProps) => {
  const { t } = useLingui();
  const { accounts } = useMyConnectedAccounts({ providers: APP_PROVIDERS });
  const { connectionProviders } =
    useFindApplicationConnectionProviders(applicationId);
  const apolloCoreClient = useApolloCoreClient();

  const isConnectionMine = accounts.some(
    (account) => account.id === connectionId,
  );

  const { data: otherMemberConnectionData } = useQuery<{
    workflowStepConnectedAccountHandle: { handle: string } | null;
  }>(WORKFLOW_STEP_CONNECTED_ACCOUNT_HANDLE, {
    client: apolloCoreClient,
    variables: { connectedAccountId: connectionId },
    skip:
      !isNonEmptyString(connectionId) ||
      !isValidUuid(connectionId) ||
      isConnectionMine,
  });

  const otherMemberConnectionHandle =
    otherMemberConnectionData?.workflowStepConnectedAccountHandle?.handle;

  return (
    <FormSelectFieldInput
      label={label}
      hint={t`Steps run with this account, including in automated runs.`}
      placeholder={t`Select an account`}
      defaultValue={connectionId}
      options={getWorkflowCodeFieldsConnectionSelectOptions({
        accounts,
        applicationId,
        connectionProviderUniversalIdentifier,
        connectionProviders,
        selectedConnectionId: connectionId,
        otherMemberConnectionLabel: isNonEmptyString(
          otherMemberConnectionHandle,
        )
          ? otherMemberConnectionHandle
          : t`Another member's account`,
      })}
      readonly={readonly}
      isNullable
      onChange={onChange}
    />
  );
};
