import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useMyPersonalConnectedAccounts } from '@/settings/app-preferences/hooks/useMyPersonalConnectedAccounts';
import { APP_CONNECTED_ACCOUNT_PROVIDERS } from '@/settings/applications/constants/AppConnectedAccountProviders';
import { getWorkflowAccountSelectOptions } from '@/workflow/workflow-steps/workflow-actions/code-action/utils/getWorkflowAccountSelectOptions';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useFindApplicationConnectionProviders } from '~/pages/settings/applications/hooks/useFindApplicationConnectionProviders';

type WorkflowEditActionAccountSelectFieldInputProps = {
  label: string;
  value: string | undefined;
  applicationId: string | undefined;
  connectionProviderName: string | undefined;
  readonly?: boolean;
  onChange: (value: string | null) => void;
};

export const WorkflowEditActionAccountSelectFieldInput = ({
  label,
  value,
  applicationId,
  connectionProviderName,
  readonly,
  onChange,
}: WorkflowEditActionAccountSelectFieldInputProps) => {
  const { t } = useLingui();
  const {
    accounts,
    loading: accountsLoading,
    error,
  } = useMyPersonalConnectedAccounts({
    providers: APP_CONNECTED_ACCOUNT_PROVIDERS,
  });
  const { connectionProviders, loading: providersLoading } =
    useFindApplicationConnectionProviders(applicationId);
  const loading = accountsLoading || providersLoading;
  const options = getWorkflowAccountSelectOptions({
    accounts,
    applicationId,
    connectionProviderName,
    connectionProviders,
  });
  const hasAvailableAccounts = options.length > 0;

  if (
    isNonEmptyString(value) &&
    !options.some((option) => option.value === value)
  ) {
    options.push({
      value,
      label: t`Previously selected account`,
      disabled: true,
    });
  }

  return (
    <FormSelectFieldInput
      label={label}
      defaultValue={value}
      options={options}
      placeholder={loading ? t`Loading accounts…` : t`Select an account`}
      hint={
        error
          ? t`Unable to load your connected accounts.`
          : !loading && !hasAvailableAccounts
            ? t`Connect an account in your app preferences.`
            : undefined
      }
      readonly={readonly || loading}
      isNullable
      onChange={onChange}
    />
  );
};
