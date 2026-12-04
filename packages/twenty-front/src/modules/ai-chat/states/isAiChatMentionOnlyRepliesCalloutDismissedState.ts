import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const isAiChatMentionOnlyRepliesCalloutDismissedState =
  createAtomState<boolean>({
    key: 'isAiChatMentionOnlyRepliesCalloutDismissed',
    defaultValue: false,
    useLocalStorage: true,
  });
