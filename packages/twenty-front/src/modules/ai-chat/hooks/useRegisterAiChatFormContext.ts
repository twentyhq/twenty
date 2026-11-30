import { useStore } from 'jotai';
import { useCallback, useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { SIDE_PANEL_PAGES_KEEPING_AI_CHAT_FORM_CONTEXT } from '@/ai-chat/constants/SidePanelPagesKeepingAiChatFormContext';
import { aiChatFormContextRegistrationsState } from '@/ai-chat/states/aiChatFormContextRegistrationsState';
import { type AiChatFormContextField } from '@/ai-chat/types/AiChatFormContext';
import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

type UseRegisterAiChatFormContextParams = {
  formId: string;
  label: string;
  readFields: () => AiChatFormContextField[];
};

const omitRegistration = (
  registrations: Record<string, AiChatFormContextRegistration>,
  formId: string,
) =>
  Object.fromEntries(
    Object.entries(registrations).filter(
      ([registeredFormId]) => registeredFormId !== formId,
    ),
  );

const omitDetachedSidePanelRegistrations = (
  registrations: Record<string, AiChatFormContextRegistration>,
) =>
  Object.fromEntries(
    Object.entries(registrations).filter(
      ([, registration]) => !registration.isDetachedFromSidePanel,
    ),
  );

export const useRegisterAiChatFormContext = ({
  formId,
  label,
  readFields,
}: UseRegisterAiChatFormContextParams) => {
  const store = useStore();
  const workspaceSurface = useWorkspaceSurface();
  const sidePanelPageId =
    workspaceSurface.type === 'side-panel'
      ? workspaceSurface.instanceId
      : undefined;

  useEffect(() => {
    store.set(aiChatFormContextRegistrationsState.atom, (registrations) => {
      const currentRegistration = registrations[formId];
      const isSameMountedForm =
        isDefined(currentRegistration) &&
        !currentRegistration.isDetachedFromSidePanel;

      return {
        ...(isDefined(sidePanelPageId)
          ? omitDetachedSidePanelRegistrations(registrations)
          : registrations),
        [formId]: {
          label,
          readFields,
          mainPath: window.location.pathname,
          sidePanelPageId,
          isDetachedFromSidePanel: false,
          lastFocusedFieldName: isSameMountedForm
            ? currentRegistration.lastFocusedFieldName
            : undefined,
          lastFocusedAt: isSameMountedForm
            ? currentRegistration.lastFocusedAt
            : undefined,
        },
      };
    });
  }, [store, formId, label, readFields, sidePanelPageId]);

  useEffect(
    () => () =>
      store.set(aiChatFormContextRegistrationsState.atom, (registrations) => {
        const registration = registrations[formId];
        const currentSidePanelPage = store
          .get(sidePanelNavigationStackState.atom)
          .at(-1);
        const isReplacedByAskAi =
          isDefined(registration) &&
          isDefined(registration.sidePanelPageId) &&
          isDefined(currentSidePanelPage) &&
          SIDE_PANEL_PAGES_KEEPING_AI_CHAT_FORM_CONTEXT.includes(
            currentSidePanelPage.page,
          );

        return isReplacedByAskAi
          ? {
              ...registrations,
              [formId]: { ...registration, isDetachedFromSidePanel: true },
            }
          : omitRegistration(registrations, formId);
      }),
    [store, formId],
  );

  const handleFieldFocus = useCallback(
    (fieldName: string) =>
      store.set(aiChatFormContextRegistrationsState.atom, (registrations) => {
        const registration = registrations[formId];

        return isDefined(registration)
          ? {
              ...registrations,
              [formId]: {
                ...registration,
                lastFocusedFieldName: fieldName,
                lastFocusedAt: Date.now(),
              },
            }
          : registrations;
      }),
    [store, formId],
  );

  return { handleFieldFocus };
};
