import { type AiChatFormContextRegistration } from '@/ai-chat/types/AiChatFormContextRegistration';

export const removeSidePanelAiChatFormContextRegistrations = (
  registrations: Record<string, AiChatFormContextRegistration>,
): Record<string, AiChatFormContextRegistration> =>
  Object.fromEntries(
    Object.entries(registrations).filter(
      ([, registration]) => registration.surface !== 'side-panel',
    ),
  );
