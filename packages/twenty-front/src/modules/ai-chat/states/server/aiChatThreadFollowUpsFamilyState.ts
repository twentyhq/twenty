import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';
import { type GetChatMessagesQuery } from '~/generated-metadata/graphql';

export const aiChatThreadFollowUpsFamilyState = createAtomFamilyState<
  GetChatMessagesQuery['chatSubscriptions'],
  { threadId: string | null }
>({
  key: 'aiChatThreadFollowUpsFamilyState',
  defaultValue: [],
});
