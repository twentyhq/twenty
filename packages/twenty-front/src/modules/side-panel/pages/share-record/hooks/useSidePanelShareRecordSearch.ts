import { useState } from 'react';

import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { type RecordSharingInvitationRecipient } from '@/object-record/record-sharing/types/RecordSharingInvitationRecipient';
import { type Sharing } from '@/object-record/record-sharing/types/Sharing';
import { getRecordSharingSearchResults } from '@/object-record/record-sharing/utils/getRecordSharingSearchResults';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';

type UseSidePanelShareRecordSearchProps<TAccessLevel extends string> = {
  sharing: Sharing<TAccessLevel> | undefined;
  recipients: RecordSharingInvitationRecipient[];
  selectedRecipients: RecordSharingInvitationRecipient[];
  generalAccess: Parameters<
    typeof getRecordSharingSearchResults
  >[0]['generalAccess'];
};

export const useSidePanelShareRecordSearch = <TAccessLevel extends string>({
  sharing,
  recipients,
  selectedRecipients,
  generalAccess,
}: UseSidePanelShareRecordSearchProps<TAccessLevel>) => {
  const [search, setSearch] = useState('');
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const searchResults = getRecordSharingSearchResults({
    search,
    sharing,
    workspaceMembers: currentWorkspaceMembers,
    currentWorkspaceMember,
    recipients,
    selectedRecipients,
    generalAccess,
  });

  return {
    search,
    onSearchChange: setSearch,
    ...searchResults,
  };
};
