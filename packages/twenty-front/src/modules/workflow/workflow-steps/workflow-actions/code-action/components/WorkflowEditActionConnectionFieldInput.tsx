import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useApplicationsWithPreferences } from '@/settings/app-preferences/hooks/useApplicationsWithPreferences';
import { useMyConnectedAccounts } from '@/settings/accounts/hooks/useMyConnectedAccounts';
import { getWorkflowCodeFieldsConnectionSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowCodeFieldsConnectionSelectOptions';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { ConnectedAccountProvider } from 'twenty-shared/types';

const APP_PROVIDERS: ReadonlySet<ConnectedAccountProvider> = new Set([
  ConnectedAccountProvider.APP,
]);

type WorkflowEditActionConnectionFieldInputProps = {
  label: string;
  connectionId: string | undefined;
  applicationId: string;
  connectionProviderName: string | undefined;
  readonly?: boolean;
  onChange: (value: string | null) => void;
};

export const WorkflowEditActionConnectionFieldInput = ({
  label,
  connectionId,
  applicationId,
  connectionProviderName,
  readonly,
  onChange,
}: WorkflowEditActionConnectionFieldInputProps) => {
  const { t } = useLingui();
  const { accounts } = useMyConnectedAccounts({ providers: APP_PROVIDERS });
  const { applicationsWithPreferences } = useApplicationsWithPreferences({
    shouldSkip: !isNonEmptyString(connectionProviderName),
  });

  const connectionProviderId = isNonEmptyString(connectionProviderName)
    ? applicationsWithPreferences
        .find(
          (applicationWithPreferences) =>
            applicationWithPreferences.application.id === applicationId,
        )
        ?.connectionProviders.find(
          (connectionProvider) =>
            connectionProvider.name === connectionProviderName,
        )?.id
    : undefined;

  return (
    <FormSelectFieldInput
      label={label}
      hint={t`Steps run with this account, including in automated runs.`}
      placeholder={t`Select an account`}
      defaultValue={connectionId}
      options={getWorkflowCodeFieldsConnectionSelectOptions({
        accounts,
        applicationId,
        connectionProviderId,
        selectedConnectionId: connectionId,
        otherMemberConnectionLabel: t`Another member's account`,
      })}
      readonly={readonly}
      isNullable
      onChange={onChange}
    />
  );
};
