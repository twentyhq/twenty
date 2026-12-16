import { useAuth } from '@/auth/hooks/useAuth';
import { availableWorkspacesState } from '@/auth/states/availableWorkspacesState';
import { currentUserState } from '@/auth/states/currentUserState';
import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { countAvailableWorkspaces } from '@/auth/utils/availableWorkspacesUtils';
import { SETTINGS_PROFILE_PAGE } from '@/settings/profile/constants/SettingsProfilePage';
import { SETTINGS_PROFILE_SECTION_IDS } from '@/settings/profile/constants/SettingsProfileSectionIds';
import { SETTINGS_PROFILE_TAB_ID } from '@/settings/profile/constants/SettingsProfileTabId';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { TooltipDelay } from '@/ui/layout/tooltip/constants/TooltipDelay';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useMutation } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { Button } from 'twenty-ui/primitives/input';
import { Tooltip } from 'twenty-ui/primitives/surfaces';
import { themeCssVariables } from 'twenty-ui/theme';
import {
  DeleteUserAccountDocument,
  DeleteUserWorkspaceDocument,
} from '~/generated-metadata/graphql';

const DELETE_ACCOUNT_MODAL_ID = 'delete-account-modal';
const LEAVE_WORKSPACE_MODAL_ID = 'leave-workspace-modal';

const DANGER_ZONE_SECTION =
  SETTINGS_PROFILE_PAGE.tabs[SETTINGS_PROFILE_TAB_ID].sections[
    SETTINGS_PROFILE_SECTION_IDS.DANGER_ZONE
  ];

const StyledDangerActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${themeCssVariables.spacing[2]};
`;

export const DeleteAccount = () => {
  const { t } = useLingui();
  const { openDialog } = useDialog();
  const { enqueueToast } = useToast();

  const [deleteUserAccount] = useMutation(DeleteUserAccountDocument);
  const [deleteUserFromWorkspace] = useMutation(DeleteUserWorkspaceDocument);
  const currentUser = useAtomStateValue(currentUserState);
  const userEmail = currentUser?.email;
  const canDeleteAccount = currentUser?.canDeleteAccount !== false;
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const currentWorkspaceMemberId = currentWorkspaceMember?.id;
  const { signOut } = useAuth();
  const availableWorkspaces = useAtomStateValue(availableWorkspacesState);
  const availableWorkspacesCount =
    countAvailableWorkspaces(availableWorkspaces);

  const userHasMultipleWorkspaces = availableWorkspacesCount > 1;

  const deleteAccount = async () => {
    await deleteUserAccount();
    await signOut();
  };

  const leaveWorkspace = async () => {
    if (!isDefined(currentWorkspaceMemberId)) {
      enqueueToast({
        status: 'error',
        children: t`Current workspace member not found.`,
      });
      return;
    }

    await deleteUserFromWorkspace?.({
      variables: {
        workspaceMemberIdToDelete: currentWorkspaceMemberId,
      },
    });
    await signOut();
  };

  return (
    <>
      <Section.Header
        title={t(DANGER_ZONE_SECTION.label)}
        description={
          userHasMultipleWorkspaces
            ? t`Delete account and all the associated data or leave workspace`
            : t`Delete account and all the associated data`
        }
      />
      <StyledDangerActions>
        {userHasMultipleWorkspaces && (
          <Button
            onClick={() => openDialog(LEAVE_WORKSPACE_MODAL_ID)}
            variant="outline"
            color="danger"
          >{t`Leave workspace`}</Button>
        )}
        <Tooltip
          content={t`Your account belongs to other workspaces. Leave this workspace, or sign in with another method to delete your account.`}
          delay={TooltipDelay.noDelay}
          side="top"
          disabled={canDeleteAccount}
        >
          <div>
            <Button
              onClick={() => openDialog(DELETE_ACCOUNT_MODAL_ID)}
              variant="outline"
              color="danger"
              disabled={!canDeleteAccount}
            >{t`Delete account`}</Button>
          </div>
        </Tooltip>
      </StyledDangerActions>
      {userHasMultipleWorkspaces && (
        <ConfirmationDialog
          confirmationValue={userEmail}
          confirmationPlaceholder={userEmail ?? ''}
          dialogId={LEAVE_WORKSPACE_MODAL_ID}
          title={t`Leave workspace`}
          subtitle={
            <>
              {t`This action cannot be undone. Your membership will be removed; synced emails and calendars stay with the workspace.`}
              <br />
              {t`Please type in your email to confirm.`}
            </>
          }
          onConfirmClick={leaveWorkspace}
          confirmButtonText={t`Leave workspace`}
        />
      )}
      <ConfirmationDialog
        confirmationValue={userEmail}
        confirmationPlaceholder={userEmail ?? ''}
        dialogId={DELETE_ACCOUNT_MODAL_ID}
        title={t`Account Deletion`}
        subtitle={
          <>
            {t`This action cannot be undone. This will permanently delete your
            entire account.`}
            <br />
            {t`Please type in your email to confirm.`}
          </>
        }
        onConfirmClick={deleteAccount}
        confirmButtonText={t`Delete account`}
      />
    </>
  );
};
