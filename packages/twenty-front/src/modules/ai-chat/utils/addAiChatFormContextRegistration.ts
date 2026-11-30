import { isDefined } from 'twenty-shared/utils';

import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';

export const addAiChatFormContextRegistration = ({
  registrations,
  formId,
  registration,
}: {
  registrations: Record<string, AiChatFormContextRegistration>;
  formId: string;
  registration: Omit<
    AiChatFormContextRegistration,
    'isReplacedInSidePanel' | 'lastFocusedFieldName'
  >;
}): Record<string, AiChatFormContextRegistration> => {
  const currentRegistration = registrations[formId];
  const isAlreadyMounted =
    isDefined(currentRegistration) &&
    !currentRegistration.isReplacedInSidePanel;

  const keptRegistrations = isAlreadyMounted
    ? registrations
    : Object.fromEntries(
        Object.entries(registrations).filter(
          ([, otherRegistration]) => !otherRegistration.isReplacedInSidePanel,
        ),
      );

  return {
    ...keptRegistrations,
    [formId]: {
      ...registration,
      isReplacedInSidePanel: false,
      lastFocusedFieldName: isAlreadyMounted
        ? currentRegistration.lastFocusedFieldName
        : undefined,
    },
  };
};
