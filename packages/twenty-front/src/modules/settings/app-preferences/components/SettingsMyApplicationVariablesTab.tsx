import { useMyApplicationVariablesForm } from '@/settings/app-preferences/hooks/useMyApplicationVariablesForm';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { SettingsApplicationDetailVariablesTab } from '@/settings/applications/components/SettingsApplicationDetailVariablesTab';

type SettingsMyApplicationVariablesTabProps = {
  applicationWithPreferences: Pick<
    ApplicationWithPreferences,
    'application' | 'variables'
  >;
  refetchApplicationsWithPreferences: () => Promise<unknown>;
};

export const SettingsMyApplicationVariablesTab = ({
  applicationWithPreferences,
  refetchApplicationsWithPreferences,
}: SettingsMyApplicationVariablesTabProps) => {
  const {
    draftApplicationVariables,
    setApplicationVariableValue,
    clearApplicationVariableValue,
  } = useMyApplicationVariablesForm({
    applicationWithPreferences,
    refetchApplicationsWithPreferences,
  });

  return (
    <SettingsApplicationDetailVariablesTab
      applicationVariables={draftApplicationVariables}
      onVariableChange={setApplicationVariableValue}
      onVariableClear={clearApplicationVariableValue}
    />
  );
};
