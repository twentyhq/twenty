import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { SettingsOptionCardContentSelect } from '@/settings/components/SettingsOptions/SettingsOptionCardContentSelect';
import { StyledSettingsSelectGroup } from '@/settings/components/SettingsOptions/StyledSettingsSelectGroup';
import { Select } from '@/ui/input/components/Select';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useMutation } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { IconApps } from 'twenty-ui/icon';
import { UpdateWorkspaceDocument } from '~/generated-metadata/graphql';

const INSTALL_POLICY_SELECT_WIDTH = 240;

type SettingsSecurityApplicationInstallPolicyProps = {
  divider?: boolean;
};

export const SettingsSecurityApplicationInstallPolicy = ({
  divider,
}: SettingsSecurityApplicationInstallPolicyProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [currentWorkspace, setCurrentWorkspace] = useAtomState(
    currentWorkspaceState,
  );
  const [updateWorkspace, { loading: isSaving }] = useMutation(
    UpdateWorkspaceDocument,
  );

  const isRestricted = currentWorkspace?.isOAuthClientInstallRestricted;

  if (!isDefined(isRestricted)) {
    return null;
  }

  const setIsRestricted = (value: boolean) =>
    setCurrentWorkspace((workspace) =>
      isDefined(workspace)
        ? { ...workspace, isOAuthClientInstallRestricted: value }
        : workspace,
    );

  const handleChange = async (value: boolean) => {
    setIsRestricted(value);

    try {
      await updateWorkspace({
        variables: { input: { isOAuthClientInstallRestricted: value } },
      });
    } catch (error) {
      setIsRestricted(isRestricted);
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return (
    <StyledSettingsSelectGroup controlWidth={INSTALL_POLICY_SELECT_WIDTH}>
      <SettingsOptionCardContentSelect
        Icon={IconApps}
        title={t`Members can connect`}
        description={t`Installed apps stay allowed until an admin removes them`}
        divider={divider}
      >
        <Select<boolean>
          dropdownId="application-install-policy-select"
          dropdownWidth={INSTALL_POLICY_SELECT_WIDTH}
          value={isRestricted}
          onChange={handleChange}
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
