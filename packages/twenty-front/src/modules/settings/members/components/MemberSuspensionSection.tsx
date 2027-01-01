import { useMutation } from '@apollo/client/react';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useToast } from 'twenty-ui/components/feedback';
import { Section } from 'twenty-ui/components/layout';
import { Status } from 'twenty-ui/primitives/data-display';
import { Button } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { getToastOptionsFromError } from '@/error-handler/utils/getToastOptionsFromError';
import { ConfirmationDialog } from '@/ui/layout/dialog/components/ConfirmationDialog';
import { useDialog } from '@/ui/layout/dialog/hooks/useDialog';
import {
  ReactivateWorkspaceMemberDocument,
  SuspendedUserWorkspacesDocument,
  SuspendWorkspaceMemberDocument,
} from '~/generated-metadata/graphql';

const SUSPEND_MEMBER_DIALOG_ID = 'workspace-member-suspend-dialog';

const StyledActionRow = styled.div`
  align-items: center;
  display: flex;
  gap: ${themeCssVariables.spacing[2]};
`;

type MemberSuspensionSectionProps = {
  workspaceMemberId: string;
  memberName: string;
  isSuspended: boolean;
};

export const MemberSuspensionSection = ({
  workspaceMemberId,
  memberName,
  isSuspended,
}: MemberSuspensionSectionProps) => {
  const { t } = useLingui();
  const { enqueueToast } = useToast();
  const { openDialog } = useDialog();

  const mutationOptions = {
    variables: { workspaceMemberId },
    refetchQueries: [SuspendedUserWorkspacesDocument],
    awaitRefetchQueries: true,
  };

  const [suspendWorkspaceMember, { loading: isSuspending }] = useMutation(
    SuspendWorkspaceMemberDocument,
    mutationOptions,
  );
  const [reactivateWorkspaceMember, { loading: isReactivating }] = useMutation(
    ReactivateWorkspaceMemberDocument,
    mutationOptions,
  );

  const handleSuspend = async () => {
    try {
      await suspendWorkspaceMember();
      enqueueToast({ status: 'success', children: t`Member suspended` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  const handleReactivate = async () => {
    try {
      await reactivateWorkspaceMember();
      enqueueToast({ status: 'success', children: t`Member reactivated` });
    } catch (error) {
      enqueueToast(getToastOptionsFromError({ error }));
    }
  };

  return (
    <Section.Root>
      <Section.Header
        title={t`Access`}
        description={
          isSuspended
            ? t`This member can't access the workspace. Their records and role are kept.`
            : t`Block this member's access and keep their records and role`
        }
      />
      <StyledActionRow>
        {isSuspended ? (
          <>
            <Status color="orange" weight="medium">{t`Suspended`}</Status>
            <Button
              size="sm"
              variant="outline"
              onClick={handleReactivate}
              loading={isReactivating}
            >{t`Reactivate`}</Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="outline"
            color="danger"
            onClick={() => openDialog(SUSPEND_MEMBER_DIALOG_ID)}
            loading={isSuspending}
          >{t`Suspend`}</Button>
        )}
      </StyledActionRow>
      <ConfirmationDialog
        dialogId={SUSPEND_MEMBER_DIALOG_ID}
        title={t`Suspend ${memberName}?`}
        subtitle={t`They will lose access at once. Their own mailboxes, calendars and connected apps will be disconnected, and have to be connected again later. Their records, role and synced emails are kept. Connections shared with the workspace and workspace API keys keep working.`}
        onConfirmClick={handleSuspend}
        confirmButtonText={t`Suspend member`}
      />
    </Section.Root>
  );
};
