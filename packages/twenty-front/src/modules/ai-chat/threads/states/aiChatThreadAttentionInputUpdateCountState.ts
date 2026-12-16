import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const aiChatThreadAttentionInputUpdateCountState =
  createAtomState<number>({
    key: 'aiChatThreadAttentionInputUpdateCountState',
    defaultValue: 0,
  });
