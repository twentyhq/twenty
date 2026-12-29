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
import { Section } from 'twenty-ui/components/layout';
import { IconApps } from 'twenty-ui/icon';
import { Card } from 'twenty-ui/primitives/surfaces';
import { UpdateWorkspaceDocument } from '~/generated-metadata/graphql';

const INSTALL_POLICY_SELECT_WIDTH = 240;

export const SettingsApplicationInstallPolicySection = () => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [currentWorkspace, setCurrentWorkspace] = useAtomState(
    currentWorkspaceState,
  );
  const [updateWorkspace] = useMutation(UpdateWorkspaceDocument);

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
    <Section.Root>
      <Section.Header
        title={t`New apps`}
        description={t`Choose which apps, such as Claude or ChatGPT, members can connect. Installed apps stay allowed until an admin removes them.`}
      />
      <Card.Root>
        <StyledSettingsSelectGroup controlWidth={INSTALL_POLICY_SELECT_WIDTH}>
          <SettingsOptionCardContentSelect
            Icon={IconApps}
            title={t`Members can connect`}
            description={
              isRestricted
                ? t`They can ask an admin for other apps`
                : t`No admin needed`
            }
          >
            <Select<boolean>
              dropdownId="application-install-policy-select"
              dropdownWidth={INSTALL_POLICY_SELECT_WIDTH}
              value={isRestricted}
              onChange={handleChange}
              options={[
                { value: false, label: t`Any app` },
                {
                  value: true,
                  label: t`Only apps installed by an admin`,
                },
              ]}
              selectSizeVariant="small"
              withSearchInput={false}
              fullWidth
            />
          </SettingsOptionCardContentSelect>
        </StyledSettingsSelectGroup>
      </Card.Root>
    </Section.Root>
  );
};
