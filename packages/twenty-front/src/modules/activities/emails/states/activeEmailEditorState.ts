import { type ActiveEmailEditor } from '@/activities/emails/types/ActiveEmailEditor';
import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const activeEmailEditorState = createAtomState<ActiveEmailEditor | null>(
  {
    key: 'activeEmailEditorState',
    defaultValue: null,
  },
);
