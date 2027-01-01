import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { type OpenRecordInWithoutSidePanel } from '@/object-record/record-index/types/OpenRecordInWithoutSidePanel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useUpdateWorkspaceMemberSettings } from '@/workspace-member/hooks/useUpdateWorkspaceMemberSettings';
import { openRecordInPreferenceState } from '@/workspace-member/states/openRecordInPreferenceState';
import { useCallback } from 'react';

export const useOpenRecordInPreference = () => {
  const currentWorkspaceMember = useAtomStateValue(currentWorkspaceMemberState);
  const openRecordInPreference = useAtomStateValue(openRecordInPreferenceState);

  const { updateWorkspaceMemberSettings } = useUpdateWorkspaceMemberSettings();

  const setOpenRecordInPreference = useCallback(
    async (value: OpenRecordInWithoutSidePanel) => {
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
