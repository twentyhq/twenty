import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const aiChatNewThreadRecipientFieldShouldFocusState =
  createAtomState<boolean>({
    key: 'aiChatNewThreadRecipientFieldShouldFocusState',
    defaultValue: false,
  });
