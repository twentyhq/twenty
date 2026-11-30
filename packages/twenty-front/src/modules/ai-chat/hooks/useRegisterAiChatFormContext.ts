import { useStore } from 'jotai';
import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { isDefined } from 'twenty-shared/utils';

import { aiChatFormContextRegistrationsState } from '@/ai-chat/states/aiChatFormContextRegistrationsState';
import { type AiChatFormContextField } from '@/ai-chat/types/AiChatFormContext';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

type UseRegisterAiChatFormContextParams = {
  formId: string;
  label: string;
  readFields: () => AiChatFormContextField[];
};

export const useRegisterAiChatFormContext = ({
  formId,
  label,
  readFields,
}: UseRegisterAiChatFormContextParams) => {
  const store = useStore();
  const { pathname } = useLocation();
  const { type: surface } = useWorkspaceSurface();

  const unregisterAiChatFormContext = useCallback(
    () =>
      store.set(aiChatFormContextRegistrationsState.atom, (registrations) =>
        Object.fromEntries(
          Object.entries(registrations).filter(
            ([registeredFormId]) => registeredFormId !== formId,
          ),
        ),
      ),
    [store, formId],
  );

  useEffect(() => {
    unregisterAiChatFormContext();

    return surface === 'side-panel' ? undefined : unregisterAiChatFormContext;
  }, [surface, unregisterAiChatFormContext]);

  useEffect(() => {
    store.set(aiChatFormContextRegistrationsState.atom, (registrations) => ({
      ...registrations,
      [formId]: {
        sourcePath: pathname,
        surface,
        label,
        readFields,
        lastFocusedFieldName: registrations[formId]?.lastFocusedFieldName,
      },
    }));
  });

  const handleFieldFocus = useCallback(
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

  return { handleFieldFocus };
};
