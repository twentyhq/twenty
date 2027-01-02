import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined, isNonEmptyArray } from 'twenty-shared/utils';

import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { currentWorkspaceState } from '@/auth/states/currentWorkspaceState';
import { type RecordSharingInvitationRecipient } from '@/object-record/record-sharing/types/RecordSharingInvitationRecipient';
import { type SharingAccessLevels } from '@/object-record/record-sharing/types/SharingAccessLevels';
import { type SharingState } from '@/object-record/record-sharing/types/SharingState';
import { getRecordSharingGeneralAccess } from '@/object-record/record-sharing/utils/getRecordSharingGeneralAccess';
import { getRecordSharingInvitationRecipients } from '@/object-record/record-sharing/utils/getRecordSharingInvitationRecipients';
import { isSameRecordSharingInvitationRecipient } from '@/object-record/record-sharing/utils/isSameRecordSharingInvitationRecipient';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type UseSidePanelShareRecordInvitationProps<TAccessLevel extends string> = Pick<
  SharingState<TAccessLevel>,
  'sharing' | 'saving' | 'setShare' | 'setPrivate'
> & {
  accessLevels: SharingAccessLevels<TAccessLevel>;
  objectLabelPlural: string;
};

export const useSidePanelShareRecordInvitation = <TAccessLevel extends string>({
  accessLevels,
  sharing,
  saving,
  setShare,
  setPrivate,
  objectLabelPlural,
}: UseSidePanelShareRecordInvitationProps<TAccessLevel>) => {
  const { t } = useLingui();
  const currentWorkspace = useAtomStateValue(currentWorkspaceState);
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const [stagedRecipients, setStagedRecipients] = useState<
    RecordSharingInvitationRecipient[]
  >([]);
  const [accessLevel, setAccessLevel] = useState(accessLevels.defaultValue);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const canInvite = isDefined(setShare) && (sharing?.canManageSharing ?? false);
  const isBusy = isSubmitting || saving;
  const workspaceName = currentWorkspace?.displayName ?? '';
  const { hasGeneralAccess, label: generalAccessLabel } =
    getRecordSharingGeneralAccess({ sharing, objectLabelPlural });
  const generalAccess = {
    hasGeneralAccess,
    label: t(generalAccessLabel),
    workspaceName,
  };
  const everyoneRecipients: RecordSharingInvitationRecipient[] =
    isDefined(setPrivate) &&
    isDefined(sharing) &&
    isDefined(currentWorkspace) &&
    !hasGeneralAccess
      ? [
          {
            kind: 'everyone',
            id: currentWorkspace.id,
            label: generalAccess.label,
          },
        ]
      : [];
  const recipients = [
    ...getRecordSharingInvitationRecipients({
      workspaceMembers: currentWorkspaceMembers,
      shares: sharing?.shares ?? [],
      roles: sharing?.roles ?? [],
      roleLabel: t`Role`,
    }),
    ...everyoneRecipients,
  ];
  const selectedRecipients = stagedRecipients.filter((stagedRecipient) =>
    recipients.some((recipient) =>
      isSameRecordSharingInvitationRecipient({
        recipient,
        otherRecipient: stagedRecipient,
      }),
    ),
  );
  const hasEveryoneRecipient = selectedRecipients.some(
    (recipient) => recipient.kind === 'everyone',
  );
  const hasInvalidAccessLevel =
    hasEveryoneRecipient && accessLevel !== accessLevels.everyoneValue;

  const onRecipientsChange = (
    nextRecipients: RecordSharingInvitationRecipient[],
  ) => {
    if (isBusy || !canInvite) {
      return;
    }

    setStagedRecipients(nextRecipients);
  };

  const onAccessLevelChange = (nextAccessLevel: TAccessLevel) => {
    if (isBusy || !canInvite) {
      return;
    }

    setAccessLevel(nextAccessLevel);
  };

  const inviteRecipient = (recipient: RecordSharingInvitationRecipient) => {
    if (recipient.kind === 'everyone') {
      return setPrivate?.(false);
    }

    const principal =
      recipient.kind === 'role'
        ? { roleId: recipient.id }
        : { workspaceMemberId: recipient.id };

    return setShare?.({ principal, accessLevel });
  };

  const onInvite = async (): Promise<boolean> => {
    if (
      isBusy ||
      !canInvite ||
      !isNonEmptyArray(selectedRecipients) ||
      hasInvalidAccessLevel
    ) {
      return false;
    }

    setIsSubmitting(true);

    const failedRecipients: RecordSharingInvitationRecipient[] = [];

    try {
      for (const recipient of selectedRecipients) {
        const updatedSharing = await inviteRecipient(recipient);

        if (!isDefined(updatedSharing)) {
          failedRecipients.push(recipient);
        }
      }

      setStagedRecipients(failedRecipients);

      return !isNonEmptyArray(failedRecipients);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    recipients,
    selectedRecipients,
    accessLevel,
    generalAccess,
    hasEveryoneRecipient,
    hasInvalidAccessLevel,
    canInvite,
    isSubmitting: isBusy,
    onRecipientsChange,
    onAccessLevelChange,
    onInvite,
  };
};
