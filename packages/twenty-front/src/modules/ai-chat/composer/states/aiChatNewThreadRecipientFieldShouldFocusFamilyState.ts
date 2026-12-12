import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const aiChatNewThreadRecipientFieldShouldFocusFamilyState =
  createAtomFamilyState<boolean, { threadId: string }>({
    key: 'aiChatNewThreadRecipientFieldShouldFocusFamilyState',
    defaultValue: false,
  });
