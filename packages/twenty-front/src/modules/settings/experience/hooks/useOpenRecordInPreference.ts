import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { DEFAULT_OPEN_RECORD_IN_PREFERENCE } from '@/object-record/record-index/constants/DefaultOpenRecordInPreference';
import { useUpdateWorkspaceMemberSettings } from '@/workspace-member/hooks/useUpdateWorkspaceMemberSettings';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useCallback } from 'react';
import { type OpenRecordInPreference } from '@/workspace-member/types/OpenRecordInPreference';

export const useOpenRecordInPreference = () => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);

  const { updateWorkspaceMemberSettings } = useUpdateWorkspaceMemberSettings();

  const openRecordInPreference =
    currentWorkspaceMember?.openRecordIn ?? DEFAULT_OPEN_RECORD_IN_PREFERENCE;

  const setOpenRecordInPreference = useCallback(
    async (value: OpenRecordInPreference) => {
      if (!currentWorkspaceMember) {
        return;
      }

      await updateWorkspaceMemberSettings({
        workspaceMemberId: currentWorkspaceMember.id,
        update: {
          openRecordIn: value,
        },
      });
    },
    [currentWorkspaceMember, updateWorkspaceMemberSettings],
  );

  return {
    openRecordInPreference,
    setOpenRecordInPreference,
  };
};
