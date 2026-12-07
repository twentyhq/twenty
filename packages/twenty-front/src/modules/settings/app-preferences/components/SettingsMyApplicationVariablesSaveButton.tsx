import { useMyApplicationVariablesForm } from '@/settings/app-preferences/hooks/useMyApplicationVariablesForm';
import { type ApplicationWithPreferences } from '@/settings/app-preferences/types/ApplicationWithPreferences';
import { useLingui } from '@lingui/react/macro';
import { IconDeviceFloppy } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';

type SettingsMyApplicationVariablesSaveButtonProps = {
  applicationWithPreferences: Pick<
    ApplicationWithPreferences,
    'application' | 'variables'
  >;
  refetchApplicationsWithPreferences: () => Promise<unknown>;
};

export const SettingsMyApplicationVariablesSaveButton = ({
  applicationWithPreferences,
  refetchApplicationsWithPreferences,
}: SettingsMyApplicationVariablesSaveButtonProps) => {
  const { t } = useLingui();
  const {
    hasUnsavedApplicationVariables,
    isSavingApplicationVariables,
    saveApplicationVariablesAndRecheckHealth,
  } = useMyApplicationVariablesForm({
    applicationWithPreferences,
    refetchApplicationsWithPreferences,
  });

  return (
    <Button
      startIcon={<IconDeviceFloppy />}
      variant="solid"
      color="accent"
      size="sm"
      onClick={saveApplicationVariablesAndRecheckHealth}
      disabled={!hasUnsavedApplicationVariables || isSavingApplicationVariables}
    >{t`Save settings`}</Button>
  );
};
