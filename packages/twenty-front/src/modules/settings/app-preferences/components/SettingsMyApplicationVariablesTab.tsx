import { useMyApplicationVariablesForm } from '@/settings/app-preferences/hooks/useMyApplicationVariablesForm';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { SettingsApplicationDetailVariablesTab } from '@/settings/applications/components/SettingsApplicationDetailVariablesTab';

type SettingsMyApplicationVariablesTabProps = {
  application: ApplicationWithPreferences['application'];
  variables: ApplicationWithPreferences['variables'];
};

export const SettingsMyApplicationVariablesTab = ({
  application,
  variables,
}: SettingsMyApplicationVariablesTabProps) => {
  const {
    draftApplicationVariables,
    setApplicationVariableValue,
    clearApplicationVariableValue,
  } = useMyApplicationVariablesForm({
    application,
    variables,
  });

  return (
    <SettingsApplicationDetailVariablesTab
      applicationVariables={draftApplicationVariables}
      onVariableChange={setApplicationVariableValue}
      onVariableClear={clearApplicationVariableValue}
    />
  );
};
