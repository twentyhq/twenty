import { createAtomFamilyState } from '@/ui/utilities/state/jotai/utils/createAtomFamilyState';

export const aiChatToolCallEditedArgumentsFamilyState = createAtomFamilyState<
  Record<string, unknown> | null,
  { toolCallId: string }
>({
  key: 'aiChatToolCallEditedArgumentsFamilyState',
  defaultValue: null,
});
