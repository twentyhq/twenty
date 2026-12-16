import { plural } from '@lingui/core/macro';

import { AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS } from '@/ai-chat/composer/constants/AiChatDraftIntroMaxListedParticipants';
import { formatDisplayList } from '~/utils/format/formatDisplayList';

export const formatAiChatParticipantNames = (names: string[]) => {
  if (names.length <= AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS) {
    return formatDisplayList(names);
  }

  const others = plural(
    names.length - AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS,
    { one: '# other', other: '# others' },
  );

  return formatDisplayList([
    ...names.slice(0, AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS),
    others,
  ]);
};
