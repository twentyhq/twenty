import { useStore } from 'jotai';
import { useCallback } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { aiChatFormContextRegistrationsState } from '@/ai-chat/states/aiChatFormContextRegistrationsState';

export const useSetAiChatFormContextFocusedField = (formId: string) => {
  const store = useStore();

  const setAiChatFormContextFocusedField = useCallback(
    (fieldName: string) =>
      store.set(aiChatFormContextRegistrationsState.atom, (registrations) => {
        const registration = registrations[formId];

        return isDefined(registration)
          ? {
              ...registrations,
              [formId]: { ...registration, lastFocusedFieldName: fieldName },
            }
          : registrations;
      }),
    [store, formId],
  );

  return { setAiChatFormContextFocusedField };
};
