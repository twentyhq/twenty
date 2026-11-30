import { isDefined } from 'twenty-shared/utils';

import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { isSidePanelItemKeepingAiChatFormContext } from '@/ai-chat/utils/isSidePanelItemKeepingAiChatFormContext';
import { type SidePanelNavigationStackItem } from '@/side-panel/states/sidePanelNavigationStackState';

export const removeAiChatFormContextRegistration = ({
  registrations,
  formId,
  currentSidePanelPage,
}: {
  registrations: Record<string, AiChatFormContextRegistration>;
  formId: string;
  currentSidePanelPage: SidePanelNavigationStackItem | undefined;
}): Record<string, AiChatFormContextRegistration> => {
  const registration = registrations[formId];

  if (!isDefined(registration)) {
    return registrations;
  }

  const otherRegistrations = Object.fromEntries(
    Object.entries(registrations).filter(
      ([registeredFormId]) => registeredFormId !== formId,
    ),
  );

  const isReplacedInSidePanel =
    isDefined(registration.sidePanelPageId) &&
    isSidePanelItemKeepingAiChatFormContext(currentSidePanelPage);

  return isReplacedInSidePanel
    ? {
        ...otherRegistrations,
        [formId]: { ...registration, isReplacedInSidePanel: true },
      }
    : otherRegistrations;
};
