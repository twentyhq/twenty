import { Trans, useLingui } from '@lingui/react/macro';

import { useAuth } from '@/auth/hooks/useAuth';
import { currentUserState } from '@/auth/states/currentUserState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useRedirectToDefaultDomain } from '@/domain-manager/hooks/useRedirectToDefaultDomain';
import { SETTINGS_GENERAL_PAGE } from '@/settings/workspace/constants/SettingsGeneralPage';
import { SETTINGS_GENERAL_SECTION_IDS } from '@/settings/workspace/constants/SettingsGeneralSectionIds';
import { SETTINGS_GENERAL_TABS } from '@/settings/workspace/constants/SettingsGeneralTabs';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { Section } from 'twenty-ui/components/layout';
import { IconTrash } from 'twenty-ui/icon';
import { Button } from 'twenty-ui/primitives/input';
import { useMutation } from '@apollo/client/react';
import { AppPath } from 'twenty-shared/types';
import { DeleteCurrentWorkspaceDocument } from '~/generated-metadata/graphql';

const DELETE_WORKSPACE_MODAL_ID = 'delete-workspace-modal';

const DANGER_ZONE_SECTION =
  SETTINGS_GENERAL_PAGE.tabs[SETTINGS_GENERAL_TABS.TABS_IDS.GENERAL].sections[
    SETTINGS_GENERAL_SECTION_IDS.DANGER_ZONE
  ];

export const DeleteWorkspace = () => {
  const [deleteCurrentWorkspace] = useMutation(DeleteCurrentWorkspaceDocument);
  const currentUser = useAtomStateValue(currentUserState);
  const userEmail = currentUser?.email;
  const { t } = useLingui();
  const { openDialog } = useDialog();

  const { signOut } = useAuth();
  const { redirectToDefaultDomain } = useRedirectToDefaultDomain();

  const deleteWorkspace = async () => {
    await deleteCurrentWorkspace();
    await signOut();
    redirectToDefaultDomain({ pathname: AppPath.SignInUp });
  };

  return (
    <>
      <Section.Header
        title={t(DANGER_ZONE_SECTION.label)}
        description={t`Delete your whole workspace`}
      />
      <Button
        startIcon={<IconTrash />}
        onClick={() => openDialog(DELETE_WORKSPACE_MODAL_ID)}
        variant="outline"
        color="danger"
      >{t`Delete workspace`}</Button>

      <ConfirmationDialog
        dialogId={DELETE_WORKSPACE_MODAL_ID}
        confirmationPlaceholder={userEmail}
        confirmationValue={userEmail}
        title={t`Workspace Deletion`}
        subtitle={
          <Trans>
            This action cannot be undone. This will permanently delete your
            entire workspace. <br /> Please type in your email to confirm.
          </Trans>
        }
        onConfirmClick={deleteWorkspace}
        confirmButtonText={t`Delete workspace`}
      />
    </>
  );
};
