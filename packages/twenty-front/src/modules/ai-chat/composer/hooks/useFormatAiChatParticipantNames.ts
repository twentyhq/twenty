import { plural } from '@lingui/core/macro';
import { useLingui } from '@lingui/react/macro';

import { AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS } from '@/ai-chat/composer/constants/AiChatDraftIntroMaxListedParticipants';

export const useFormatAiChatParticipantNames = () => {
  const { t } = useLingui();

  return (names: string[]) => {
    const [firstName, secondName, thirdName] = names;

    switch (names.length) {
      case 0:
        return '';
      case 1:
        return firstName;
      case 2:
        return t`${firstName} and ${secondName}`;
      case 3:
        return t`${firstName}, ${secondName} and ${thirdName}`;
      default: {
        const others = plural(
          names.length - AI_CHAT_DRAFT_INTRO_MAX_LISTED_PARTICIPANTS,
          { one: '# other', other: '# others' },
        );

        return t`${firstName}, ${secondName}, ${thirdName} and ${others}`;
      }
    }
  };
};
