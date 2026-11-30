import { useStore } from 'jotai';
import { useEffect } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { aiChatFormContextRegistrationsState } from '@/ai-chat/states/aiChatFormContextRegistrationsState';
import {
  type AiChatFormContextField,
  type AiChatFormContextResource,
} from '@/ai-chat/types/AiChatFormContext';
import { addAiChatFormContextRegistration } from '@/ai-chat/utils/addAiChatFormContextRegistration';
import { removeAiChatFormContextRegistration } from '@/ai-chat/utils/removeAiChatFormContextRegistration';
import { sidePanelNavigationStackState } from '@/side-panel/states/sidePanelNavigationStackState';
import { useWorkspaceSurface } from '@/ui/layout/hooks/useWorkspaceSurface';

type AiChatFormContextEffectProps = {
  formId: string;
  label: string;
  resource?: AiChatFormContextResource;
  readFields: () => AiChatFormContextField[];
};

export const AiChatFormContextEffect = ({
  formId,
  label,
  resource,
  readFields,
}: AiChatFormContextEffectProps) => {
  const store = useStore();
  const workspaceSurface = useWorkspaceSurface();
  const sidePanelPageId =
    workspaceSurface.type === 'side-panel'
      ? workspaceSurface.instanceId
      : undefined;
  const resourceType = resource?.type;
  const resourceId = resource?.id;

  useEffect(() => {
    store.set(aiChatFormContextRegistrationsState.atom, (registrations) =>
      addAiChatFormContextRegistration({
        registrations,
        formId,
        registration: {
          label,
          resource:
            isDefined(resourceType) && isDefined(resourceId)
              ? { type: resourceType, id: resourceId }
              : undefined,
          readFields,
          mainPath: window.location.pathname,
          sidePanelPageId,
        },
      }),
    );
  }, [
    store,
    formId,
    label,
    resourceType,
    resourceId,
    readFields,
    sidePanelPageId,
  ]);

  useEffect(
    () => () =>
      store.set(aiChatFormContextRegistrationsState.atom, (registrations) =>
        removeAiChatFormContextRegistration({
          registrations,
          formId,
          currentSidePanelPage: store
            .get(sidePanelNavigationStackState.atom)
            .at(-1),
        }),
      ),
    [store, formId],
  );

  return null;
};
