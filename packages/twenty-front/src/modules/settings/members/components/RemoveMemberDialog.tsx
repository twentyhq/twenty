import { useMutation, useQuery } from '@apollo/client/react';
import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';
import { SettingsPath } from 'twenty-shared/types';
import { isNonEmptyArray } from 'twenty-shared/utils';
import { useToast } from 'twenty-ui/components/feedback';
import { Button } from 'twenty-ui/primitives/input';

import { useApolloCoreClient } from '@/object-metadata/hooks/useApolloCoreClient';
import { useHasPermissionFlag } from '@/settings/roles/hooks/useHasPermissionFlag';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import { useRunCoreWorkflowsAsMe } from '@/workflow/run-identity/hooks/useRunCoreWorkflowsAsMe';
import { formatWorkflowNames } from '@/workflow/run-identity/utils/formatWorkflowNames';
import { type WorkspaceMember } from '@/workspace-member/types/WorkspaceMember';
import {
  DeleteUserWorkspaceDocument,
  PermissionFlagType,
} from '~/generated-metadata/graphql';
import { GetCoreWorkflowsRunningAsDocument } from '~/generated/graphql';
import { useNavigateSettings } from '~/hooks/useNavigateSettings';

type RemoveMemberDialogProps = {
  dialogId: string;
  member: Pick<WorkspaceMember, 'id' | 'name'>;
};

export const RemoveMemberDialog = ({
  dialogId,
  member,
}: RemoveMemberDialogProps) => {
  const { t } = useLingui();
  const navigateSettings = useNavigateSettings();
  const { enqueueToast } = useToast();
  const { closeDialog } = useDialog();
  const apolloCoreClient = useApolloCoreClient();
  const canManageWorkflows = useHasPermissionFlag(PermissionFlagType.WORKFLOWS);
  const canManageMembers = useHasPermissionFlag(
    PermissionFlagType.WORKSPACE_MEMBERS,
  );
  const { runCoreWorkflowsAsMe, isChangingRunIdentity } =
    useRunCoreWorkflowsAsMe();
  const [deleteUserFromWorkspace, { loading: isDeleting }] = useMutation(
    DeleteUserWorkspaceDocument,
  );
  const { data } = useQuery(GetCoreWorkflowsRunningAsDocument, {
    client: apolloCoreClient,
    variables: { workspaceMemberId: member.id },
    fetchPolicy: 'cache-and-network',
    skip: !canManageWorkflows || !canManageMembers,
  });

  const { workflows = [], hiddenCount = 0 } =
    data?.coreWorkflowsRunningAs ?? {};
  const hasWorkflowsToTakeOver = isNonEmptyArray(workflows);
  const memberName = member.name.firstName;
  const workflowNames = formatWorkflowNames(workflows);
  const isLoading = isDeleting || isChangingRunIdentity;

  const removeMember = async ({
    shouldTakeOverWorkflows,
  }: {
    shouldTakeOverWorkflows: boolean;
  }) => {
    closeDialog(dialogId);

    try {
      if (shouldTakeOverWorkflows) {
        await runCoreWorkflowsAsMe(workflows.map(({ id }) => id));
      }
      await deleteUserFromWorkspace({
        variables: { workspaceMemberIdToDelete: member.id },
      });
      enqueueToast({
        status: 'success',
        children: t`Member removed from workspace`,
      });
      navigateSettings(SettingsPath.WorkspaceMembersPage);
    } catch (error) {
      enqueueToast({
        status: 'error',
        children:
          error instanceof Error
            ? error.message
            : t`Unable to delete member right now`,
      });
    }
  };

  return (
    <ConfirmationDialog
      dialogId={dialogId}
      title={t`Remove member from workspace`}
      subtitle={
        <>
          <p>{t`This action cannot be undone. This member will be removed and unassigned from their records. Their synced emails and calendars will stop syncing and be reassigned to you.`}</p>
          {hasWorkflowsToTakeOver && (
            <p>
              {plural(workflows.length, {
                one: `# active workflow runs as ${memberName}: ${workflowNames}. It will stop, unless you take it over and it runs with your access.`,
                other: `# active workflows run as ${memberName}: ${workflowNames}. They will stop, unless you take them over and they run with your access.`,
              })}
            </p>
          )}
          {hiddenCount > 0 && (
            <p>
              {plural(hiddenCount, {
                one: `# private workflow that runs as ${memberName} will also stop.`,
                other: `# private workflows that run as ${memberName} will also stop.`,
              })}
            </p>
          )}
        </>
      }
      onConfirmClick={() => removeMember({ shouldTakeOverWorkflows: false })}
      confirmButtonText={t`Remove member`}
      AdditionalButtons={
        hasWorkflowsToTakeOver && (
          <Button
            onClick={() => removeMember({ shouldTakeOverWorkflows: true })}
            disabled={isLoading}
            fullWidth
            variant="outline"
          >{t`Take over and remove`}</Button>
        )
      }
      loading={isLoading}
    />
  );
};
