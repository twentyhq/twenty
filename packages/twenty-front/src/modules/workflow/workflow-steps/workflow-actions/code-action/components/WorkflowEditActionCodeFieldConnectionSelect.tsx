import { myConnectedAccountsState } from '@/accounts/states/myConnectedAccountsState';
import { filterActiveConnectedAccountsOfApplication } from '@/accounts/utils/filterActiveConnectedAccountsOfApplication';
import { AppMenuItemIcon } from '@/applications/components/AppMenuItemIcon';
import { FormSelectFieldInput } from '@/object-record/record-field/ui/form-types/components/FormSelectFieldInput';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { type VariablePickerComponent } from '@/ui/input/types/VariablePickerComponent';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { isString } from '@sniptt/guards';
import { SettingsPath } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { IconPlus } from 'twenty-ui/icon';
import { PermissionFlagType } from '~/generated-metadata/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

type WorkflowEditActionCodeFieldConnectionSelectProps = {
  label: string;
  inputValue: unknown;
  applicationId?: string;
  readonly?: boolean;
  onChange: (value: unknown) => void;
  VariablePicker?: VariablePickerComponent;
};

export const WorkflowEditActionCodeFieldConnectionSelect = ({
  label,
  inputValue,
  applicationId,
  readonly,
  onChange,
  VariablePicker,
}: WorkflowEditActionCodeFieldConnectionSelectProps) => {
  const { t } = useLingui();
  const myConnectedAccounts = useAtomStateValue(myConnectedAccountsState);
  const hasConnectedAccountsPermission = useHasPermissionFlag(
    PermissionFlagType.CONNECTED_ACCOUNTS,
  );
  const navigateSettings = useNavigateSettings();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const options = filterActiveConnectedAccountsOfApplication({
    connectedAccounts: myConnectedAccounts,
    applicationId,
  }).map((connectedAccount) => ({
    label: connectedAccount.name ?? connectedAccount.handle,
    value: connectedAccount.id,
    LeftComponent: <AppMenuItemIcon applicationId={applicationId} />,
  }));

  return (
    <FormSelectFieldInput
      label={label}
      defaultValue={isString(inputValue) ? inputValue : undefined}
      options={options}
      onChange={onChange}
      VariablePicker={VariablePicker}
      readonly={readonly}
      isNullable
      callToActionButton={
        hasConnectedAccountsPermission && isDefined(applicationId)
          ? {
              onClick: () => {
                closeSidePanelMenu();
                navigateSettings(SettingsPath.AppPreferencesApp, {
                  applicationId,
                });
              },
              Icon: IconPlus,
              text: t`Add account`,
            }
          : undefined
      }
    />
  );
};
