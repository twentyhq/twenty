import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { Select } from '@/ui/input/components/Select';
import { useUpdateCurrentWorkspace } from '@/settings/workspace/hooks/useUpdateCurrentWorkspace';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconApps } from 'twenty-ui/icon';

const INSTALL_POLICY_SELECT_WIDTH = 240;

export const SettingsSecurityApplicationInstallPolicy = () => {
  const { t } = useLingui();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const { updateCurrentWorkspace, isSaving } = useUpdateCurrentWorkspace();

  const isRestricted = currentWorkspace?.isOAuthClientInstallRestricted;

  if (!isDefined(isRestricted)) {
    return null;
  }

  return (
    <StyledSettingsSelectGroup controlWidth={INSTALL_POLICY_SELECT_WIDTH}>
      <SettingsOptionCardContentSelect
        Icon={IconApps}
        title={t`Members can connect`}
        description={t`Installed apps stay allowed until an admin removes them`}
        divider
      >
        <Select<boolean>
          dropdownId="application-install-policy-select"
          dropdownWidth={INSTALL_POLICY_SELECT_WIDTH}
          value={isRestricted}
          onChange={(value) =>
            updateCurrentWorkspace({ isOAuthClientInstallRestricted: value })
          }
          disabled={isSaving}
          options={[
            { value: false, label: t`Any app` },
            { value: true, label: t`Only apps installed by an admin` },
          ]}
          selectSizeVariant="small"
          withSearchInput={false}
          fullWidth
        />
      </SettingsOptionCardContentSelect>
    </StyledSettingsSelectGroup>
  );
};
