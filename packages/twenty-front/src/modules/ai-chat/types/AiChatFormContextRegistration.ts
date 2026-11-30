import { type AiChatFormContextField } from '@/ai-chat/types/AiChatFormContext';
import { type WorkspaceSurfaceContextValue } from '@/ui/layout/contexts/WorkspaceSurfaceContext';

export type AiChatFormContextRegistration = {
  sourcePath: string;
  surface: WorkspaceSurfaceContextValue['type'];
  label: string;
  readFields: () => AiChatFormContextField[];
  lastFocusedFieldName?: string;
};
