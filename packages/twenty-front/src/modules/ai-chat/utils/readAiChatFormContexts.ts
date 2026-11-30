import { isDefined } from 'twenty-shared/utils';

import { type AiChatFormContext } from '@/ai-chat/types/AiChatFormContext';
import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { buildAiChatFormContext } from '@/ai-chat/utils/buildAiChatFormContext';

export const readAiChatFormContexts = ({
  registrations,
  pathname,
  isSidePanelOpened,
}: {
  registrations: Record<string, AiChatFormContextRegistration>;
  pathname: string;
  isSidePanelOpened: boolean;
}): AiChatFormContext[] =>
  Object.values(registrations)
    .filter((registration) =>
      registration.surface === 'side-panel'
        ? isSidePanelOpened
        : registration.sourcePath === pathname,
    )
    .map(({ label, readFields, lastFocusedFieldName }) =>
      buildAiChatFormContext({
        label,
        fields: readFields(),
        lastFocusedFieldName,
      }),
    )
    .filter(isDefined);
