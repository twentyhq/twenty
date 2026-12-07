import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useMyConnectedAccounts } from '@/settings/accounts/hooks/useMyConnectedAccounts';
import { getWorkflowCodeFieldsConnectionSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsConnectionSelectOptions';
import { useLingui } from '@lingui/react/macro';
import { ConnectedAccountProvider } from 'twenty-shared/types';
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
        otherMemberConnectionLabel: t`Another member's account`,
      })}
      readonly={readonly}
      isNullable
      onChange={onChange}
    />
  );
};
