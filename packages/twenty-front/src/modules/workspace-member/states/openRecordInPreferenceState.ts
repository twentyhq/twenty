import { currentWorkspaceMemberState } from '@/auth/states/currentWorkspaceMemberState';
import { DEFAULT_OPEN_RECORD_IN_PREFERENCE } from '@/object-record/record-index/constants/DefaultOpenRecordInPreference';
import { type OpenRecordInWithoutSidePanel } from '@/object-record/record-index/types/OpenRecordInWithoutSidePanel';
import { replaceSidePanelWithSplitView } from '@/object-record/record-index/utils/replaceSidePanelWithSplitView';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';

// Narrowed so chips don't re-render on unrelated member changes.
export const openRecordInPreferenceState =
  createAtomSelector<OpenRecordInWithoutSidePanel>({
    key: 'openRecordInPreferenceState',
    get: ({ get }) =>
      replaceSidePanelWithSplitView(
        get(currentWorkspaceMemberState)?.openRecordIn ??
          DEFAULT_OPEN_RECORD_IN_PREFERENCE,
      ),
  });
