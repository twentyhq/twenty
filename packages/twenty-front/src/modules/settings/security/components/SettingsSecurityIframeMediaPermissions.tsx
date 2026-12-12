import { useMutation } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { type IframeMediaPermission } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { iframeMediaApprovalsState } from '@/media-access/states/iframeMediaApprovalsState';
import { removeIframeMediaApprovalsForOrigin } from '@/media-access/utils/removeIframeMediaApprovalsForOrigin';
import { SettingsSecurityIframeMediaPermissionForm } from '@/settings/security/components/SettingsSecurityIframeMediaPermissionForm';
import { SettingsSecurityIframeMediaPermissionsTable } from '@/settings/security/components/SettingsSecurityIframeMediaPermissionsTable';
import { SettingsSecurityIframeMediaPermissionsProvider } from '@/settings/security/contexts/SettingsSecurityIframeMediaPermissionsContext';
import { SETTINGS_GENERAL_PAGE } from '@/settings/workspace/constants/SettingsGeneralPage';
import { SETTINGS_GENERAL_SECTION_IDS } from '@/settings/workspace/constants/SettingsGeneralSectionIds';
import { SETTINGS_GENERAL_TABS } from '@/settings/workspace/constants/SettingsGeneralTabs';
import { useAtomState } from '@/ui/utilities/state/jotai/hooks/useAtomState';
import { useSetAtomState } from '@/ui/utilities/state/jotai/hooks/useSetAtomState';
import { UpdateWorkspaceIframeMediaPermissionsDocument } from '~/generated-metadata/graphql';

const StyledContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${themeCssVariables.spacing[4]};
`;

const IFRAME_MEDIA_PERMISSIONS_SECTION =
  SETTINGS_GENERAL_PAGE.tabs[SETTINGS_GENERAL_TABS.TABS_IDS.SECURITY].sections[
    SETTINGS_GENERAL_SECTION_IDS.IFRAME_MEDIA_PERMISSIONS
  ];

export const SettingsSecurityIframeMediaPermissions = () => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const [currentWorkspace, setCurrentWorkspace] = useAtomState(
    currentWorkspaceState,
  );
  const setIframeMediaApprovals = useSetAtomState(iframeMediaApprovalsState);
  const [updatePermissions, { loading: isSaving }] = useMutation(
    UpdateWorkspaceIframeMediaPermissionsDocument,
  );
  const permissions = currentWorkspace?.iframeMediaPermissions ?? [];

  const savePermission = async (permission: IframeMediaPermission) => {
    if (isSaving) {
      return false;
    }

    try {
      const { data } = await updatePermissions({
        variables: { input: permission },
      });

      if (!isDefined(data?.updateWorkspaceIframeMediaPermissions)) {
        return false;
      }

      const { iframeMediaPermissions } =
        data.updateWorkspaceIframeMediaPermissions;

      setCurrentWorkspace((previousWorkspace) =>
        isDefined(previousWorkspace)
          ? { ...previousWorkspace, iframeMediaPermissions }
          : previousWorkspace,
      );
      setIframeMediaApprovals((approvals) =>
        removeIframeMediaApprovalsForOrigin({
          approvals,
          origin: permission.origin,
        }),
      );
      return true;
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
      return false;
    }
  };

  return (
    <Section.Root>
      <Section.Header
        title={t(IFRAME_MEDIA_PERMISSIONS_SECTION.label)}
        description={t`Websites whose iframe widgets can ask members for their microphone or camera. Changes apply after a page reload.`}
      />
      <StyledContent>
        <SettingsSecurityIframeMediaPermissionsProvider
          value={{ savePermission }}
        >
          <SettingsSecurityIframeMediaPermissionForm
            disabled={isSaving}
            permissions={permissions}
          />
          <SettingsSecurityIframeMediaPermissionsTable
            disabled={isSaving}
            permissions={permissions}
          />
        </SettingsSecurityIframeMediaPermissionsProvider>
      </StyledContent>
    </Section.Root>
  );
};
