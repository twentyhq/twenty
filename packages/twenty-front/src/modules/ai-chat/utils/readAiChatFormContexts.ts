import { isDefined } from 'twenty-shared/utils';

import { AI_CHAT_FORM_CONTEXT_LIMITS } from '@/ai-chat/constants/AiChatFormContextLimits';
import { type AiChatFormContext } from '@/ai-chat/types/AiChatFormContext';
import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { buildAiChatFormContext } from '@/ai-chat/utils/buildAiChatFormContext';
import { isAiChatFormContextRegistrationActive } from '@/ai-chat/utils/isAiChatFormContextRegistrationActive';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

export const readAiChatFormContexts = ({
  registrations,
  pathname,
  isSidePanelOpened,
  currentSidePanelPage,
}: {
  registrations: Record<string, AiChatFormContextRegistration>;
  pathname: string;
  isSidePanelOpened: boolean;
  currentSidePanelPage: SidePanelNavigationStackItem | undefined;
}): AiChatFormContext[] =>
  Object.entries(registrations)
    .filter(([, registration]) =>
      isAiChatFormContextRegistrationActive({
        registration,
        pathname,
        isSidePanelOpened,
        currentSidePanelPage,
      }),
    )
    .sort(
      ([, first], [, second]) =>
        (second.lastFocusedAt ?? 0) - (first.lastFocusedAt ?? 0),
    )
    .map(([formId, registration]) =>
      buildAiChatFormContext({ formId, registration }),
    )
    .filter(isDefined)
    .slice(0, AI_CHAT_FORM_CONTEXT_LIMITS.maxForms);
