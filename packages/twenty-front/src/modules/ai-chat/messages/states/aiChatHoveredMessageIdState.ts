import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const aiChatHoveredMessageIdState = createAtomState<string | null>({
  key: 'aiChatHoveredMessageIdState',
  defaultValue: null,
});
